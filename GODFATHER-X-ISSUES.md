Issue 1:
Name: Stray "H" before the doctype puts the whole app into quirks mode and shows a visible "H"
1. [Medium] [CONFIRMED BUG] Stray "H" before the doctype puts the whole app into quirks mode and shows a visible "H"

    * Location: >> index.html, document prologue (the text before the `<!DOCTYPE html>` declaration), line(s) 1, 2
    * Why it’s an issue: Classification CONFIRMED BUG, because the defect changes how every browser builds and lays out the page. (1) What the code does now: physical line 1 of index.html holds the single character "H", and the doctype only follows on line 2. (2) How it executes: on every page load (entry point: the browser opening index.html, in Safari, in the installed PWA, or through the service worker), the HTML parser starts in its "initial" insertion mode. The HTML standard says that any character other than whitespace in that mode, before a doctype, is a parse error that sets the document to quirks mode. The "H" then implies `<html>` and `<head>`, and because it is text it also closes the head and opens `<body>`. When the parser reaches `<!DOCTYPE html>` on line 2 it is already inside the body, so the doctype is discarded as a second parse error. Everything from line 3 onward, including the `<meta>` tags, all 50 `<script>` blocks and all 14 `<style>` blocks, is placed inside `<body>`. (3) What it should do: the document should begin with the doctype, so that the page is parsed in standards mode ("no-quirks"; `document.compatMode === "CSS1Compat"`) and contains no stray text. (4) Why it matters: quirks mode (also called "BackCompat" mode, the browser's emulation of 1990s rendering) changes the CSS rules the 2,789-line engine stylesheet and the other style blocks were written for. For example, tables do not inherit font size and colour from the body, percentage heights on html and body resolve differently, the line height of inline images and boxes is computed differently, and some invalid CSS (unitless lengths) is accepted instead of ignored. On top of that, the letter "H" is drawn as text at the very top of the app. (5) Affected: every screen of the app (prediction form, results tables, tracker, Live page, Learning Hub), on every device. (6) Technical dependencies: none in JavaScript. The defect is purely in the byte stream the parser reads, and no script reads or corrects `document.compatMode`.
    * Proof: Executed. The pinned index.html (SHA-256 19f6fd32…4bfda2) was parsed with parse5 7, a parser that implements the HTML standard's tree-building algorithm and runs no scripts and makes no network requests. Script `evidence/quirks.js`: `parse5.parse(html, {sourceCodeLocationInfo: true, onParseError})`, then it reports `doc.mode`, the number of doctype nodes, the first non-blank text node in `<body>` and the parse errors on lines 1–3. Actual output: `document mode: quirks`, `first body text node: "H\n\n\n\n" at line 1`, `doctype nodes: 0`, `early parse errors: missing-doctype@1:1`. Expected output for a correct page: `document mode: no-quirks`, no stray body text, 1 doctype node. The same script run on a scratch copy in which only line 1 was emptied prints `document mode: no-quirks`, `doctype nodes: 1`, no early parse errors, and the copy still has 118,101 lines. This establishes that line 1 alone causes the quirks-mode parse.
    * Damage to the engine: Every screen is laid out under quirks-mode CSS rules instead of the standards-mode rules the stylesheets assume, and a stray "H" appears above the app on every load. No prediction, probability or stored value is changed by this defect. The visual impact on each individual screen has not been measured, so it is not quantified here.
    * Permanent fix: (a) index.html, document prologue, line 1. (b) BEFORE (lines 1–2):
```
H
<!DOCTYPE html>
```
(c) AFTER (lines 1–2; line 1 becomes an empty line, so that every later physical line number, including every lock note, document and test that cites an index.html line, stays exactly the same; the HTML standard ignores whitespace before the doctype):
```

<!DOCTYPE html>
```
(d) Application steps: 1. Open index.html. 2. Delete the single character "H" on line 1 and leave the empty line in place. 3. Save with LF line endings and no other change. (e) Related items: none in code. No lock line is touched, and no line number elsewhere changes. sw.js caches index.html under its existing cache name, so the corrected page reaches installed PWAs through the normal update flow; nothing else needs to change. (f) Test procedure (network blocked): 1. Run `node quirks.js index.html <folder containing node_modules/parse5>` on the edited file; expected `document mode: no-quirks`, `doctype nodes: 1`, no `first body text node`. 2. Run `wc -l index.html`; expected 118101. 3. Run `node tests/run-inline-script-syntax.js`; expected every inline script still parses. (g) Adjacent behaviour: run every test referenced by the workflows in .github/workflows (for example `node tests/run-step3-tests.js`, `node tests/run-godfather-e2e-tests.js`); all must pass unchanged, because only a non-script line before the doctype changed.
    * Improvement after the fix: Before: `document.compatMode` is "BackCompat", the doctype is discarded, every meta, script and style element sits inside `<body>`, and a letter "H" appears at the top of the app. After: `document.compatMode` is "CSS1Compat", the head holds the meta, script and style elements, the stylesheets render under the standards-mode rules they were written for, and no stray letter is shown.

Issue 2:
Name: Shadow-instance Worker budget counts locally blocked writes as Worker requests, so the cap is used up and shadow captures are discarded without any request being sent
1. [Medium] [CONFIRMED BUG] Shadow-instance Worker budget counts locally blocked writes as Worker requests, so the cap is used up and shadow captures are discarded without any request being sent

    * Location: >> index.html, bb-shadow-slate-guard-v1 `window.fetch` wrapper and its budget counter `window.__bbWorkerBudget`, line(s) 53, 75–85 (inside CLIENT-#206a; the write block it runs before is CLIENT-#198); affected consumers in bb-shadow-slate-v1: `nearWorkerCap` line(s) 111369, 111372, 111398; the capture cut rule line(s) 111403–111410; the reconstruct loop stop rule line(s) 111764–111765
    * Why it’s an issue: Classification CONFIRMED BUG, a new defect inside a locked area (CLIENT-#206a), reported under the new-evidence rule. It differs from the original locked defect: that defect was that shadow runs had no Worker request budget at all, while this one is that the budget, now present, counts requests that are never sent. (1) What the code does now: in a shadow instance (a page opened with `?bbShadowSlate=1`, which predicts a whole slate for the learner only), every `fetch` to a `*.workers.dev` URL first goes through the budget block on lines 75–81. That block increments `W.sent` and `W.byRoute[route]` on line 80, or, once `W.sent >= W.cap`, increments `W.refusedOverCap` and rejects on line 79. Only after that does line 82 run `allowed()`, which blocks every Worker write except the marked learner upload (`POST /learn-sync/v1/batches`) and rejects it locally on line 84, without sending anything. (2) How it executes: entry point `.github/workflows/shadow-slate.yml` → `tools/shadow-slate-job.js` opens the page with `?bbShadowSlate=1`. During each `predictOne` the normal app code tries its usual tracker, settings and cloud-sync writes (the CLIENT-#198 note records 311 such blocked writes in the first live run). Each attempt runs line 80 (`W.sent++`), then lines 82–84 block it. These phantom counts push `W.sent` towards `W.cap * 0.85`, and `nearWorkerCap()` (line 111369) then stops the run (lines 111372, 111398, 111765) before the real request budget is spent. Once `W.sent` has reached the cap, every further blocked write also takes the line 79 branch and increments `refusedOverCap`. Lines 111403–111410 compare `refusedOverCap` before and after each game and, when it rose, mark that game's capture `cut-by-worker-budget` and record the outcome `WORKER_BUDGET_REACHED`, even when the only refused call was a write that would have been blocked and cost nothing. (3) What it should do: the CLIENT-#206a design is that "shadow/rebuild instances count every Worker request by route, stop at a per-session cap". Only requests that actually leave the page for the Worker should be counted or refused as over the cap. Writes refused by the CLIENT-#198 guard cost the Worker nothing and should touch neither `sent` nor `refusedOverCap`. (4) Why it matters: shadow runs stop early and predict fewer games, and captures with complete inputs are excluded from the learner upload, so the learner receives less evidence. The `status.worker.byRoute` figures that the job stores also overstate real Worker usage (a route such as `/cloud-sync` shows requests that were never sent). (5) Affected: the whole-slate shadow job (shadow-slate.yml, every 6 hours), the Last-10 reconstruction job (reconstruct-last10.yml, which uses the same stop rule at line 111765), the learner batches they upload, and the Worker-usage diagnostics they report. (6) Dependencies: `workerRoute()` (lines 54–64), `unneeded()` (lines 65–69), `allowed()` (lines 34–42), `markedUpload()` (lines 26–33), `window.__bbWorkerBudget` (line 53), `nearWorkerCap()` (line 111369) and the capture cut rule (lines 111403–111410).
    * Proof: Executed. Script `evidence/shadow-budget.js` loads index.html lines 9–101 verbatim from the pinned file (the real bb-shadow-slate-guard-v1 block, with the `<script>` tags stripped) into a Node `vm` context. It sets `location.search = "?bbShadowSlate=1&workerCap=50"` and replaces the original `fetch` with a stub that only records calls, so nothing reaches the network. Steps and observed output: 1. 50 calls of `fetch(W + "/cloud-sync?user=x", {method: "POST"})` (all blocked by `allowed()`). Output: `sent=50 refusedOverCap=0 requestsOnWire=0 byRoute={"/cloud-sync":50}`. 2. One genuine read, `fetch(W + "/sporty/list?x=1")`. Output: rejected with `shadow instance: Worker request budget reached (50)`, `refusedOverCap` = 1, requests on the wire = 0. 3. One more blocked write. Output: rejected with the budget message instead of the write-blocked message, and `refusedOverCap` = 2. Expected for correct behaviour: after step 1, `sent` = 0 and `byRoute` empty (no request left the page); step 2 is sent; step 3 is rejected as a blocked write with `refusedOverCap` unchanged. Static path from there to the lost captures: line 111403 snapshots `refusedOverCap`, line 111404 runs `predictOne`, and line 111405 sees the increase from step 3 and marks the game `cut-by-worker-budget` (line 111407) with outcome `WORKER_BUDGET_REACHED` (line 111408).
    * Damage to the engine: Shadow-slate and Last-10 reconstruction runs can stop before their real Worker budget is spent. Games whose inputs were complete can be excluded from the learner upload as "cut by worker budget". The per-route Worker usage stored in the run status overstates real traffic, and that figure is the one the owner uses to watch the free-plan limit. The number of games lost per run depends on how many writes the app attempts in each run. The CLIENT-#198 note records 311 blocked writes in one run, which against the default cap of 3,000 is about 10% of the budget spent on requests that were never sent. Losses for other runs have not been measured.
    * Permanent fix: Locked code: owner authorisation required before any change. The counting and refusal lines are inside the scope of CLIENT-#206a (index.html lines 43–81), and the write block they precede is CLIENT-#198 (lines 34–42 and 82–85), so no edit of those lines is proposed here. For the owner's decision, the behaviour that must result from any authorised change is: (1) a request that `allowed()` refuses is rejected locally without changing `W.sent`, `W.byRoute` or `W.refusedOverCap`; (2) only requests that are passed to the original `fetch` are counted against the cap; (3) `refusedOverCap` rises only when a request that would otherwise have been sent is refused. Once the owner authorises a change, the test procedure (network blocked) is: 1. Run `evidence/shadow-budget.js` against the changed file; expected after step 1: `sent=0 refusedOverCap=0 requestsOnWire=0 byRoute={}`. 2. Expected after step 2: the read is passed to the stub (`requestsOnWire=1`, `sent=1`). 3. Expected after step 3: rejection message `shadow instance: write blocked (POST …)` and `refusedOverCap=0`. 4. Run `node tests/run-learner-fix-tests.js` (the only test file that exercises the shadow guard), `node tests/run-do-budget-tests.js` and `node tests/run-fast-repredict-tests.js`; all must pass. Adjacent behaviour to confirm: `GET /sporty/live` is still refused as not needed, `/sporty/*` reads are still refused when `?reconstruct=1` or `?verifyFast=1` is present, and marked `POST /learn-sync/v1/batches` uploads still pass when the cap has been reached.
    * Improvement after the fix: Before: with `workerCap=50`, 50 blocked tracker writes and zero real requests leave the shadow page with `sent=50`, so the next real read is refused, the run stops, and the current game's capture is marked `cut-by-worker-budget`. After: the same 50 blocked writes leave `sent=0`, the shadow run keeps its whole cap of 50 real requests for provider reads and uploads, games with complete inputs are uploaded, and the per-route usage in the run status matches the requests the Worker actually received.

Issue 3:
Name: The retired Step 4 local purge still runs on every load where one localStorage flag is unreadable and deletes the live learner, ledger and tracker IndexedDB stores
1. [Medium] [UNPROVEN] The retired Step 4 local purge still runs on every load where one localStorage flag is unreadable and deletes the live learner, ledger and tracker IndexedDB stores

    * Location: >> index.html, `bbStep4RetirePurge` (local sweep after the retired cloud purge), line(s) 149–199; live stores it deletes: `BB_AL_DB_NAME = "BB_AUTONOMOUS_LEARNER_DB_V1"` line(s) 90351; Step 3 ledger `LS_KEY`/`IDB_NAME = "BB_HIST_LEDGER_V1"` line(s) 117290–117291; tracker store `BB_DB_NAME = "BBEngineData"` line(s) 33869; durable layer `bbDurableInstall`: patched `Storage.prototype.setItem` line(s) 549–565, `hydrate` line(s) 762–821, `syncLedger` line(s) 934–1063 (the cloud half of the purge is CLIENT-#200, lines 116–148, and is not part of this observation)
    * Why it’s an issue: This is an UNPROVEN observation: the code path is proven, but no evidence yet shows that a real device reaches its trigger state. (1) What the code does now: the second script on the page (line 103) reads one localStorage key, `bb_step4_retired_v2`, with the browser's native `getItem` (line 151). If that key is not "1", it removes every localStorage key starting with `BB_HIST`, `bb_engine_tracker_state_` or `bb_tk3` (lines 152–160). It deletes the IndexedDB databases `BB_HIST_LEDGER_V1`, `BB_HIST_REPAIR_QUEUE_V1` and `BB_AUTONOMOUS_LEARNER_DB_V1` (lines 161–163), deletes every `bb_engine_tracker_state_*` record in `BBEngineData.trackerStore` (lines 166–198), and then tries to write the flag (line 165, at the latest after 4 seconds, line 199), hiding any error. (2) How it executes: on every page load, before any other storage code runs (entry point: boot). (3) What it should do: the comment on lines 104–109 describes a one-time purge of the retired historical-repair engine's stores, and CLIENT-#200 records that the cloud half of the same purge was retired on 2026-12-14 because it "re-ran from every browser without a local flag". The local half keeps the same trigger, a single local flag, and its target list now names stores that the current build uses as live stores: `BB_AUTONOMOUS_LEARNER_DB_V1` is the live learner database (line 90351), and `BB_HIST_LEDGER_V1` is the live Step 3 historical ledger (lines 117290–117291, whose localStorage key also matches the `BB_HIST` prefix on line 152). It should never delete live stores. (4) A concrete trigger the code itself creates: by the time `setFlag` runs, the durable layer installed at line 323 has replaced `Storage.prototype.setItem` (lines 549–565). If localStorage is full, that replacement keeps the value only in its in-memory `overflow` map, mirrors it into the `BB_DURABLE_V1` IndexedDB copy and rethrows; line 165 swallows the error. On the next load, line 151 runs before the durable layer exists, the native `getItem` returns null, and the whole purge runs again. `hydrate` (line 797) then tries to restore the flag into the still-full localStorage, fails the same way, and the cycle repeats on every load for as long as localStorage stays full. The engine treats a full localStorage as a real condition: it has an automatic storage steward (lines 102626–102644) that warns at 4.3 MB "of ~5 MB". (5) Affected: the learner database, the Step 3 historical ledger, the historical repair queue and the tracker records in `BBEngineData`. (6) Dependencies and what limits the damage: the localStorage removals on lines 152–160 run before the durable layer patches `Storage.prototype`, so they are not recorded as deletions, and `hydrate` restores every missing localStorage key from `BB_DURABLE_V1` on the same load (line 797: `want = cur == null …`). Learner runs that the durable `ledger` store mirrors are re-added by `syncLedger` (lines 945–986). The IndexedDB-only content (the Step 3 ledger database, the repair queue, the `BBEngineData` tracker records, and learner runs or learner metadata that the mirror does not hold) has no such restore.
    * Proof: UNPROVEN. Proven by static code proof: the path line 151 → lines 152–163 → lines 166–198 runs on any load where the native `localStorage.getItem("bb_step4_retired_v2")` is not "1". The deleted names are the live store names at lines 90351 and 117290–117291. The quota path is line 165 (`ls.setItem` inside `try {} catch (_fl) {}`) → line 553 (native `setItem` throws) → line 560 (`overflow[key] = "1"`) → line 563 (rethrow, swallowed at line 165) → next load, line 151 (native read, null). Also checked: none of the engine's own cleanup paths removes the flag (`bbFreeStorage`, lines 5135–5240, removes only `engineVolCache_v1` and `snapshot_*`, trims named stores and prunes tracker JSON; the integrity sweep at lines 15555–15585 only edits `bb_engine_tracker_state_*` values), and no code calls `localStorage.clear()`. Not proven: that a real device reaches either trigger state, namely a localStorage so full that a 20-character key cannot be added, or localStorage keys lost while IndexedDB is kept. To confirm or reject it: (1) in scratch, with the network blocked and a fake IndexedDB, run lines 103–1621 against a localStorage stub that throws `QuotaExceededError` on any new key, seed `BB_AUTONOMOUS_LEARNER_DB_V1` and `BB_HIST_LEDGER_V1`, load twice, and confirm that both databases are deleted on each load; (2) on an iPhone (Safari and the installed PWA), record the localStorage size the app actually reaches, using the storage steward's own figure.
    * Damage to the engine: If a trigger state occurs, every affected page load deletes the Step 3 historical ledger database, the repair queue and the tracker records in `BBEngineData`, and deletes the learner database, which `syncLedger` then rebuilds only from whatever the durable mirror holds. Under the quota trigger this repeats on every load. Recovery of what is lost depends on the cloud copies. How often the trigger states occur is unknown, so no frequency is claimed.
    * Permanent fix: No replacement code is given, because this observation is UNPROVEN. What must be verified first, and how: 1. Run the scratch reproduction from the Proof, step (1), with the network blocked, to confirm that lines 149–199 delete the live learner and ledger databases on each load while the flag cannot be written. 2. Measure on the owner's iPhone whether localStorage reaches the point where a new key cannot be added. 3. Ask the owner to confirm whether the one-time Step 4 local purge of 2026-12-12 still has any store left to clean. If steps 1 and 2 confirm the risk, the owner decides whether to retire the local sweep the way CLIENT-#200 retired the cloud sweep (keep only the setting of the flag), or to restrict its target list to names that no current code uses. Neither change touches a locked line, because CLIENT-#200 covers only lines 116–148.
    * Improvement after the fix: Before: on any load where the flag cannot be read natively, the live Step 3 ledger, repair queue, tracker records and learner database are deleted before the app starts, and under a full localStorage this happens on every load. After (once verified and fixed): an unreadable or unwritable flag can no longer destroy live data; at most it is re-set, and every live database survives.

Issue 4:
Name: Deleted learner runs come back from the durable mirror on the next load, because the mirror delete result is ignored and the ledger reconcile still has no tombstones
1. [Medium] [CONFIRMED BUG] Deleted learner runs come back from the durable mirror on the next load, because the mirror delete result is ignored and the ledger reconcile still has no tombstones

    * Location: >> index.html, `bbDurableInstall` → `syncLedger` line(s) 934–1063 (CLIENT-#117; branch tests on counts at 945, 988, 1043; re-add of mirror-only ids at 968–974 and 1010–1016), `deleteBatches` line(s) 911–933; `installBBAutonomousLearner` → `bbALDeleteBatches` line(s) 92087–92154 (mirror delete at 92142–92147); `syncLedger` caller with the `add` callback line(s) 92651–92670; callers of `bbALDeleteBatches` line(s) 92220, 92280, 92361
    * Why it’s an issue: Classification CONFIRMED BUG, which includes a regression of the locked fix CLIENT-#117. That lock states the fix as "reconcile by record IDs, revision and deletion tombstones, not count alone". The function at this commit reconciles by id only, still chooses its branch by comparing counts, and has no revision or tombstone handling. (1) What the code does now: when learner runs are deleted (the no-line purge at 92200–92220, the event purge at 92270–92280, and the edit/delete path at 92350–92361 all call `bbALDeleteBatches`), the runs are removed from memory and from the learner IndexedDB (`BB_AUTONOMOUS_LEARNER_DB_V1`), and then `await window.bbDurable.deleteBatches(list)` (line 92145) asks the durable mirror (the `ledger` store of the separate `BB_DURABLE_V1` database) to delete them. `deleteBatches` returns `false` when its transaction cannot run (line 926; `tx()` resolves `null` when `openDb()` fails, times out after 7 s, is blocked, or the transaction aborts, lines 466–487). The caller ignores that result, and `deleteBatches` has already dropped the ids from its pending queue (lines 913–915), so the deletion is never retried. (2) How it executes: on the next page load the learner finishes loading and, 1.2 s later, calls `bbDurable.syncLedger` (line 92653). `syncLedger` counts the mirror (line 940). Because the mirror still holds the deleted runs, `mirrorN > local.length` (line 945), and every mirror id that is not in memory is passed to `api.add` (lines 968–974), which pushes it back into `g_bbAL.batches` and writes it back to the learner database (`bbALPutBatch`, line 92659). The equal-count branch (lines 988–1016) re-adds mirror-only ids in the same way. (3) What it should do: a run the learner deleted must stay deleted. The reconcile must tell "deleted on purpose" apart from "lost locally" (the tombstone the lock describes) and must not let counts decide which side is authoritative. (4) Why it matters: the deleted runs are the ones the learner removed on purpose, namely runs with no bookmaker line and no result (92200–92218) and unsettled runs of purged events (92270–92278). Bringing them back puts them back into training and into the counts shown in the Learning Hub, and the "Recovered N runs from the durable copy" notice (line 92667) reports them as a recovery. The count-only branch choice has a second effect: when the local store holds more runs than the mirror (line 1043), mirror-only runs are never recovered, even when they were genuinely lost locally. (5) Affected: the learner ledger (`g_bbAL.batches` and `BB_AUTONOMOUS_LEARNER_DB_V1`), everything trained from it, and the Learning Hub counts. (6) Dependencies: `tx`, `openDb` (lines 386–490), `deleteBatches`, `syncLedger`, `bbALDeleteBatches`, `bbALPutBatch`.
    * Proof: Static code proof. Path, in order, with the values at each step. 1. The no-line purge collects `doomed = ["run-17"]` and calls `bbALDeleteBatches(["run-17"])` (line 92220). 2. Lines 92090–92135 remove `run-17` from `g_bbAL.batches` and from the learner database. 3. Line 92144 `await window.bbDurable.flush()`, then line 92145 `await window.bbDurable.deleteBatches(["run-17"])`. With `openDb()` resolving `null` (for example the 7-second timeout at lines 412–417 fired because another tab held the database), `tx()` resolves `null` (line 467), `step(0)` resolves `false` (line 926), and `deleteBatches` returns `false` (line 931). Line 913 has already removed `run-17` from `ledgerQ`. Nothing reads the returned `false` (line 92145 discards it), and no retry exists. The mirror still holds `run-17`. 4. Next load, line 92653: `syncLedger` → line 940 `mirrorN = local.length + 1` → line 945 is true → lines 968–972: `run-17` is not in `have`, so `api.add(run-17)` runs → line 92658 `g_bbAL.batches.push(run-17)` and line 92659 `bbALPutBatch(run-17)` → line 983 `api.finish(1)` → line 92667 shows "Recovered 1 runs from the durable copy." Expected: `run-17` stays deleted, and no recovery is reported.
    * Damage to the engine: Runs the learner deleted on purpose (no-line rows, purged unsettled events) are put back into the live learner ledger and its database whenever the earlier mirror delete failed. They then feed training, the forecast-error profiles and the Learning Hub figures, and are reported to the owner as recovered data. How often the mirror delete fails has not been measured.
    * Permanent fix: (a) The lines that would need to change to restore the full CLIENT-#117 behaviour (count-independent branch choice, revisions, tombstones inside `syncLedger`, lines 934–1063) are locked code: owner authorisation required before any change to them, and no edit of them is proposed. The fix below changes only unlocked code, in `installBBAutonomousLearner`: it records deleted ids as tombstones and refuses to re-add them through the `add` callback that `syncLedger` calls. (b) BEFORE, index.html lines 92142–92147 (in `bbALDeleteBatches`):
```
try {
if (window.bbDurable) {
await window.bbDurable.flush();
await window.bbDurable.deleteBatches(list);
}
} catch (_d) {}
```
AFTER:
```
bbALRememberDeletedIds(list);
try {
if (window.bbDurable) {
await window.bbDurable.flush();
const mirrorDeleted = await window.bbDurable.deleteBatches(list);
if (mirrorDeleted !== true) g_bbAL.lastNotice = "Durable mirror delete pending for " + list.length + " runs; they will not be re-added.";
}
} catch (_d) {}
```
BEFORE, index.html lines 92652–92670 (the `syncLedger` call):
```
if (window.bbDurable) setTimeout(function() {
window.bbDurable.syncLedger({
getBatches: function() {
return g_bbAL.batches;
},
add: function(b) {
g_bbAL.batches.push(b);
bbALPutBatch(b);
},
mergeMeta: function(m) {
bbALMergeMeta(m);
},
finish: function(n) {
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
g_bbAL.lastNotice = "Recovered " + n + " runs from the durable copy.";
bbALSaveMeta();
bbALNotify();
}
});
}, 1200);
```
AFTER:
```
if (window.bbDurable) setTimeout(function() {
const deletedIds = bbALReadDeletedIds();
const tombstoned = [];
window.bbDurable.syncLedger({
getBatches: function() {
return g_bbAL.batches;
},
add: function(b) {
if (b && b.id != null && deletedIds.has(String(b.id))) {
tombstoned.push(b.id);
return;
}
g_bbAL.batches.push(b);
bbALPutBatch(b);
},
mergeMeta: function(m) {
bbALMergeMeta(m);
},
finish: function(n) {
if (tombstoned.length) {
try {
window.bbDurable.deleteBatches(tombstoned.slice());
} catch (_td) {}
}
const recovered = n - tombstoned.length;
if (recovered <= 0) return;
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
g_bbAL.lastNotice = "Recovered " + recovered + " runs from the durable copy.";
bbALSaveMeta();
bbALNotify();
}
});
}, 1200);
```
New helpers, inserted immediately before line 92087 (`async function bbALDeleteBatches(ids) {`), inside the same function scope:
```
const BB_AL_DELETED_IDS_KEY = "BB_AL_DELETED_IDS_V1";
function bbALReadDeletedIds() {
try {
const arr = JSON.parse(localStorage.getItem(BB_AL_DELETED_IDS_KEY) || "[]");
return new Set(Array.isArray(arr) ? arr.map(String) : []);
} catch (_e) {
return new Set;
}
}
function bbALRememberDeletedIds(ids) {
try {
const cur = Array.from(bbALReadDeletedIds());
const seen = new Set(cur);
(ids || []).forEach(function(id) {
const s = String(id == null ? "" : id);
if (s && !seen.has(s)) {
seen.add(s);
cur.push(s);
}
});
localStorage.setItem(BB_AL_DELETED_IDS_KEY, JSON.stringify(cur.slice(-5000)));
} catch (_e) {}
}
```
(d) Application steps: 1. Insert the two helpers and the constant before line 92087. 2. Replace lines 92142–92147 as shown. 3. Replace lines 92652–92670 as shown. 4. Do not touch lines 934–1063. (e) Related items: the key `BB_AL_DELETED_IDS_V1` is not in `SKIP_PREFIX` (line 332), so the durable layer mirrors it and it survives a localStorage loss. The cap of 5,000 ids bounds its size to roughly 100 KB. The learner backup import path (`bbALImportFile`) is not affected, because it does not go through this `add` callback, so a deliberately restored backup can still bring a run back. (f) Test procedure, in scratch with the network blocked and `fake-indexeddb` installed as `indexedDB`: 1. Boot the page code with three learner runs `run-1`, `run-2`, `run-3`, and wait until the durable mirror holds all three. 2. Replace `window.bbDurable.deleteBatches` with a stub that resolves `false`, and call `bbALDeleteBatches(["run-2"])`. 3. Restore the real `deleteBatches`, start a fresh page instance on the same fake database, and wait 2 s. Expected before the fix: `g_bbAL.batches` holds `run-2` again and `lastNotice` is "Recovered 1 runs from the durable copy." Expected after the fix: `g_bbAL.batches` holds only `run-1` and `run-3`, no recovery notice is set, and the mirror no longer holds `run-2`. 4. Delete the mirror's copy of `run-3` and remove `run-3` from memory, but do not tombstone it (this simulates a genuine local loss); start a fresh instance. Expected: `run-3` is recovered, and "Recovered 1 runs" is shown. (g) Adjacent behaviour: run `node tests/run-learner-fix-tests.js`, `node tests/run-idb-tests.js` and `node tests/run-idb-migration-tests.js`; all must pass.
    * Improvement after the fix: Before: a no-line run deleted by the purge comes back on the next load whenever the mirror delete failed, and the owner is told it was "recovered". After: a run the learner deleted on purpose is never re-added from the mirror, the mirror copy is deleted on the next load, and the recovery notice counts only runs that were genuinely lost locally.

Issue 5:
Name: H2H uses up to 10 meetings in the projection and input paths but 5 in other builders, against the recorded "H2H stays Last 5" decision
1. [Medium] [CONFIRMED BUG] H2H uses up to 10 meetings in the projection and input paths but 5 in other builders, against the recorded "H2H stays Last 5" decision

    * Location: >> index.html, constant `BB_H2H_WINDOW` and its comment, line(s) 2869–2870; builders capped at 5 by `meetings.slice(0, 5)`: line(s) 3953–3956, 4189–4192; paths that take up to 10: SofaScore H2H fill line(s) 19532, 19594–19598; config object `h2h.window` line(s) 30676; H2H input boxes `setBox` line(s) 49878; H2H series readers line(s) 72130, 72135–72138; temporal decay profile line(s) 74223; second-half projection H2H sample `h2hSampleWindow` line(s) 74358; H2 projection H2H series line(s) 74843, 74846; design record docs/engine-overhaul/MASTER-CHECKLIST.md line(s) 36, 81
    * Why it’s an issue: Classification CONFIRMED BUG, a conformance defect against recorded design decision D03 ("H2H stays Last 5", recorded in MASTER-CHECKLIST.md at lines 36 and 81 and restated as the owner's current decision for this audit), and an internal inconsistency in the same concept. (1) What the code does now: line 2870 sets `BB_H2H_WINDOW = 10`, and the comment on line 2869 cites a "Director order 2026-12-13 (model adoption): H2H uses up to the 10 most recent eligible meetings". No document in the repository records that order. Two builders cut the meetings to five before the window is applied (`var latest = meetings.slice(0, 5)`, lines 3953 and 4189), so they use at most 5 meetings. Every other path slices with `BB_H2H_WINDOW` and uses up to 10. (2) How it executes: when the user taps a fixture, the SofaScore H2H fill writes up to 10 meetings into the `aFTH2H`/`bFTH2H`/`a1HH2H`/`b1HH2H` input boxes (lines 19594–19598). The ESPN/provider path writes up to 10 through `setBox` (line 49878). The H2H series readers return up to 10 values to the projection (lines 72130–72138). The second-half projection takes up to 10 meetings (line 74358), and the H2 projection averages up to 10 (lines 74843–74846). Meanwhile, the H2H rows built at lines 3953 and 4189 for the same matchup stop at 5. (3) What it should do: H2H must use one window everywhere, and the recorded decision is Last 5. (4) Why it matters: when a matchup has 6–10 eligible meetings, the H2H blend that moves the projection (and so the edge and the PLAY/NO PLAY decision) averages older meetings that the recorded design excludes. The same matchup is also described by 5 meetings in some outputs and by up to 10 in others, so the H2H figures shown and stored are not comparable. (5) Affected: every league with H2H data, in the FT, H1 and second-half projections, the H2H input boxes, and the H2H policy object reported at line 30676. (6) Dependencies: `BB_H2H_MIN_MEETINGS` (2), `getMassacreH2HSeries`, `bbH2HTemporalDecayProfile`, and the H2H blend that consumes these series.
    * Proof: Static code proof with a hand-computed example. Take a matchup with 8 verified eligible meetings, newest first. Lines 3951–3956 sort them newest first and take `latest = meetings.slice(0, 5)`, so 5 rows are built. Line 74358 sets `h2hSampleWindow = BB_H2H_WINDOW` = 10, and the loop that follows (`if (rawA.length >= h2hSampleWindow) return;`) accepts all 8 meetings. Lines 74843–74846 slice `h2h.A.slice(0, 10)` and keep all 8. Lines 19594–19595 write `h2hA.slice(0, 10)` = 8 values into the FT H2H input boxes. Expected under the recorded decision: 5 meetings in every path. The 8-meeting average and the 5-meeting average differ whenever meetings 6–8 differ from the mean of meetings 1–5.
    * Damage to the engine: H2H-blended projections (FT, H1, second half, H2) use up to twice as many meetings as the recorded design allows, including meetings from up to two seasons earlier (`BB_H2H_FROM_ISO = "2024-01-01"`, line 2868), and the H2H data shown to the owner mixes 5-meeting and 10-meeting windows. The size of the projection shift depends on each matchup's history and has not been measured.
    * Permanent fix: (a) index.html, constant `BB_H2H_WINDOW` and its comment, lines 2869–2870. (b) BEFORE:
```
/* Director order 2026-12-13 (model adoption): H2H uses up to the 10 most recent eligible meetings inside the accepted season range — newest first, never padded or duplicated; the actual verified count is recorded and drives the reliability ramp. */
const BB_H2H_WINDOW = 10;
```
(c) AFTER:
```
/* H2H stays Last 5 (docs/engine-overhaul/MASTER-CHECKLIST.md, director order record): up to the 5 most recent eligible meetings inside the accepted season range — newest first, never padded or duplicated; the actual verified count is recorded and drives the reliability ramp. One constant for every H2H path. */
const BB_H2H_WINDOW = 5;
```
(d) Application steps: 1. Replace lines 2869–2870 as shown. 2. Leave lines 3953 and 4189 unchanged; they already equal the window. 3. Make no other code change: every other path reads `BB_H2H_WINDOW`. (e) Related items: the H2H policy object at line 30676 reports the new value automatically. `BB_710.h2hWindow` (line 2876) is already 5, and the CLIENT-#40 qualification rule (line 4703) is unaffected. Any test that asserts a 10-meeting H2H window must be updated to 5: search `tests/` for `BB_H2H_WINDOW` and for H2H arrays longer than 5. (f) Test procedure (network blocked): 1. Load the H2H builder functions from the edited file in Node and feed the H2H series reader `getMassacreH2HSeries` 8 verified meetings for one team pair; expected `A.length === 5` and `B.length === 5`, both holding the 5 newest meetings. 2. Feed the second-half projection the same 8 meetings; expected `rawA.length === 5`. 3. Feed exactly 1 meeting; expected the existing below-minimum behaviour (`BB_H2H_MIN_MEETINGS = 2`) is unchanged. (g) Adjacent behaviour: run `node tests/run-strict-l20-tests.js`, `node tests/run-l20-core-tests.js` and `node tests/run-godfather-e2e-tests.js`; all must pass.
    * Improvement after the fix: Before: with 8 eligible meetings, the projection averages all 8 while the H2H rows built at lines 3953 and 4189 show 5. After: every H2H path, input box and projection uses the same 5 newest meetings, matching the recorded decision.

Issue 6:
Name: Signal-model empirical Bayes shrink toward a global fit never runs because no bucket-only fit key is ever built
1. [Low] [DEAD CODE] Signal-model empirical Bayes shrink toward a global fit never runs because no bucket-only fit key is ever built

    * Location: >> index.html, `bbFitShrinkFromTracker` line(s) 2428–2448 and `bbSignalFitMap` line(s) 2486–2504; key builder `bbSignalEntriesForRow` line(s) 2397–2405
    * Why it’s an issue: Classification DEAD CODE: the blocks run on every refit but can never change a result. (1) What the code does now: `bbSignalEntriesForRow` builds exactly one key per training row, `league|competitionId|seasonId|bucket` (line 2400), and returns no other entry. Both fitting functions then loop over every key containing "|", take the last segment as `bucket`, and look up `out[bucket]` (lines 2431 and 2488), a key made only of the bucket name such as "ft". (2) How it executes: `bbFitShrinkFromTracker` and `bbSignalStoreChronologicalVersions` (via `bbSignalFitMap`) run when the signal model is refitted from the learner ledger. (3) What it should do: either shrink each scoped fit toward a fit that actually exists, or not contain a shrink step at all. (4) Why it matters: `out[bucket]` is always `undefined`, so `globalFit` is always missing, the `if (!globalFit || !leagueFit) return;` guard always returns, and `empiricalBayesShrink` and `bbFitRowMeans` are never called from these blocks. A reader of the code believes per-competition fits are shrunk toward a global fit; they are not. The only shrink actually applied is the `n / (n + 20)` blend with the defaults in `bbSignalModelParams` (line 2105). (5) Affected: the signal-model fits stored in `BB_SIGNAL_MODEL_LEARNED` and `BB_SIGNAL_MODEL_LEARNED_VERSIONS_V1`. (6) Dependencies: `bbSignalGroupRows`, `bbFitShrinkRows`, `empiricalBayesShrink`, `bbFitRowMeans`. CLIENT-#173 (line 108173) records the owner's rule that league-wide and market-wide fallbacks must not be activated, so the dead blocks must not be "repaired" by adding a global key.
    * Proof: Static code proof. Line 2400: `key = [lk, String(r.competitionId), String(r.seasonId), String(r.bucket)].join("|")`, so every key has four segments, for example `nba|46|2026|ft`. Line 2398 returns `[]` for any row missing one of those fields, so no other key shape is produced. `bbSignalGroupRows` (lines 2406–2411) groups only by these keys. In `bbFitShrinkFromTracker`, `out` therefore holds only four-segment keys. For `nba|46|2026|ft`, line 2430 gives `bucket = "ft"`, line 2431 gives `globalFit = out["ft"] = undefined`, and line 2433 returns. The same steps apply at lines 2488–2489 in `bbSignalFitMap`. Lines 2434–2447 and 2490–2503 are unreachable for every possible input.
    * Damage to the engine: No numerical effect: the stored fits are exactly the raw `bbFitShrinkRows` results. The damage is in clarity: the code claims a hierarchical shrink that does not exist, which could mislead anyone tuning or auditing the signal model.
    * Permanent fix: (a) index.html, `bbFitShrinkFromTracker` lines 2428–2448 and `bbSignalFitMap` lines 2486–2504. (b) BEFORE (lines 2428–2448):
```
Object.keys(out).forEach(key => {
if (!key.includes("|")) return;
const bucket = key.slice(key.lastIndexOf("|") + 1);
const globalFit = out[bucket];
const leagueFit = out[key];
if (!globalFit || !leagueFit) return;
const shrunk = empiricalBayesShrink({
k: leagueFit.k,
sd: leagueFit.sd
}, leagueFit.n, {
k: globalFit.k,
sd: globalFit.sd
}, 40);
const m = bbFitRowMeans(by[key]);
out[key] = {
...leagueFit,
k: shrunk.k,
a: m ? m.meanY - shrunk.k * m.meanX : leagueFit.a,
sd: Math.max(1e-6, shrunk.sd)
};
});
```
(c) AFTER: delete lines 2428–2448 entirely, and delete lines 2486–2504 (the identical block in `bbSignalFitMap`, which begins `Object.keys(out).forEach(key => {` and ends `});` just before `return out;`). Nothing replaces them: scoped fits are exact-competition only, as CLIENT-#173 requires, and the `n / (n + 20)` blend in `bbSignalModelParams` remains the shrink. (d) Application steps: 1. Delete lines 2486–2504 first, so the earlier line numbers do not move. 2. Delete lines 2428–2448. (e) Related items: `bbFitRowMeans` (lines 2315–2340) has no other caller, so it becomes unused once both blocks are gone. Delete it in the same change, and remove the string "bbFitRowMeans" from OMEGA's code-fingerprint list `ALLOW` (line 98908). That list also names `bbFitShrinkRows` and `bbSignalFitMap`, and `dnaSnapshot` (lines 99766–99787) hashes the source of every listed function, so this edit changes OMEGA's code fingerprint once and puts learned corrections on probation once, as with any engine code change. Keep `empiricalBayesShrink`, because other callers use it. (f) Test procedure (network blocked): 1. In Node, load lines 2315–2538 from the original file and from the edited file, with a stub `window.__bbALBridge.signalFitRows` that returns 50 rows across two competitions. 2. Call `bbFitShrinkFromTracker()` on both versions; expected: the stored `BB_SIGNAL_MODEL_LEARNED` JSON is byte-identical. 3. Call `bbSignalStoreChronologicalVersions(rows)` on both versions; expected: identical stored version arrays. (g) Adjacent behaviour: run `node tests/run-learner-fix-tests.js` and `node tests/run-evidence-tests.js`; all must pass.
    * Improvement after the fix: Before: about 40 lines describe a global shrink that never runs. After: the fitting code shows exactly what is fitted, namely exact-competition fits blended with the defaults by `n / (n + 20)`, and stores byte-identical results.

Issue 7:
Name: Booking-code recommender asks for the live Last-10 window but its recent-form rows are capped at 5 games, and the result is labelled "last10"
1. [Medium] [CONFIRMED BUG] Booking-code recommender asks for the live Last-10 window but its recent-form rows are capped at 5 games, and the result is labelled "last10"

    * Location: >> index.html, `bb710RegulationRows` line(s) 3264; `bb710FixtureSeries` line(s) 3358; `bb710BuildRecentFormComponents` line(s) 3506, 3528, 3550, 3574, 3577 (function carries CLIENT-#17, whose protected unit is the market field selection, not the window size); caller `apRICollectCandidate` line(s) 87856; CLIENT-#193 note line(s) 19652; constant `BB_LIVE_FORM_WINDOW` line(s) 19653; docs/engine-overhaul/LEARNER-BACKTEST-MASTER-AUDIT.md line(s) 670
    * Why it’s an issue: Classification CONFIRMED BUG. It is a conformance defect against recorded design decision D03 ("Live Last-10 everywhere: one constant drives projections, trap gates, the booking-code recommender, …"), and new evidence that the CLIENT-#193 fix does not reach the booking-code recommender. (1) What the code does now: the booking-code recommender (`apRICollectCandidate`, the Auto Parlay "recent projection for ladder lines") calls `bb710BuildRecentFormComponents(market, BB_LIVE_FORM_WINDOW)` with `BB_LIVE_FORM_WINDOW = 10` (line 87856). That function computes `n = Math.min(10, limit) = 10` (line 3506), but the rows it receives are already capped at 5. For FT and team-total markets it calls `bb710RegulationRows(idx, teamId, cutoff, n, false)`, whose line 3264 sets `max = Math.min(5, Math.floor(limit))` = 5. For every period market it calls `bb710FixtureSeries(base, 5)` with a literal 5 (line 3528), and that function also caps `take` at `Math.min(5, …)` (line 3358). `uniqueLatest(…).slice(0, n)` (line 3550) cannot restore the missing games. The result still reports `requested: 10` (line 3574) and `source: "separate_same_competition_scored_and_allowed_histories_last10"` (line 3577). (2) How it executes: the user opens Auto Parlay / booking-code recommendations → `apRICollectCandidate` runs once per candidate market and line → the recent offence/defence projection at lines 87866–87868 is averaged over at most 5 games per team. (3) What it should do: under D03 and CLIENT-#193, the recommender must use the same live Last-10 window as the projection, up to 10 verified games per team. (4) Why it matters: the recommender's "recent projection" uses a different sample (Last 5) from the main projection (Last 10), so the ladder lines it recommends are judged against a projection the engine itself no longer uses, and the "last10" label makes the 5-game result look compliant. LEARNER-BACKTEST-MASTER-AUDIT.md line 670 records that the function "now honours its `limit` argument (it was hard-coded to 5)", which is not true for any market at this commit. (5) Affected: every booking-code recommendation (Auto Parlay ladder candidates), in every league and market the recommender covers. (6) Dependencies: `overallGameRows5` holds the full overall window (line 16362 assigns `overallRows` to it, so the 10 rows exist), `bb710BuildFormWindowDiagnostics` (line 72204, which deliberately asks for 5 and must keep doing so), `BB_LIVE_FORM_WINDOW` (line 19653).
    * Proof: Static code proof with a hand-computed example. Team A has 10 verified regulation rows in `root.A.overall.overallGameRows5`, newest first, FT totals 160, 150, 170, 155, 165, 140, 175, 145, 180, 150. The recommender calls `bb710BuildRecentFormComponents("ft", 10)`: line 3506 gives `n = 10`; line 3518 calls `bb710RegulationRows(idx, idA, cutoff, 10, false)`; line 3264 gives `max = Math.min(5, 10) = 5`; line 3265 keeps the first 5 rows; line 3550 slices 5 rows to at most 10, which leaves 5. The returned `A.market` therefore holds 160, 150, 170, 155, 165, with mean 160. Expected under D03: all 10 values, with mean (160+150+170+155+165+140+175+145+180+150)/10 = 1590/10 = 159. The returned object nevertheless says `requested: 10` and `source: "…histories_last10"`. For a period market such as `h1`, line 3528 passes 5 directly, so the result is at most 5 rows regardless of the request.
    * Damage to the engine: Booking-code (Auto Parlay) recommendations are built from a 5-game recent projection while the engine's predictions use 10 games, contradicting the owner's "live Last-10 everywhere" order. The diagnostic label claims the 10-game window. The size of the projection difference depends on each team's last 10 games (1 point in the example above).
    * Permanent fix: (a) index.html: `bb710RegulationRows` line 3264, `bb710FixtureSeries` line 3358, `bb710BuildRecentFormComponents` line 3528. The diagnostics caller (line 72204) passes 5 and keeps getting 5. (b) BEFORE, line 3264:
```
const max = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min(5, Math.floor(Number(limit))) : 5;
```
AFTER, line 3264:
```
const max = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min(typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10, Math.floor(Number(limit))) : 5;
```
BEFORE, line 3358:
```
const take = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min(5, Math.floor(Number(limit))) : 5;
```
AFTER, line 3358:
```
const take = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min(typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10, Math.floor(Number(limit))) : 5;
```
BEFORE, line 3528:
```
const raw = bb710FixtureSeries(base, 5);
```
AFTER, line 3528:
```
const raw = bb710FixtureSeries(base, n);
```
(c) Application steps: 1. Replace the three lines exactly as shown. 2. Change nothing else: callers that pass 5 or no limit keep the 5-game window, and only callers that ask for more (the recommender, with 10) receive up to 10 games. (d) Related items: the minimum of 5 valid games at line 3582 stays as it is. CLIENT-#17's market field selection is untouched. docs/engine-overhaul/LEARNER-BACKTEST-MASTER-AUDIT.md line 670 then becomes true and needs no edit. (e) Test procedure (network blocked): 1. In Node, define `AppState.context.data` with `A`/`B` `overall.overallGameRows5` arrays of 10 verified rows each (fields `eventId`, `date` before the cutoff, `regulationScoreVerified: true`, integer `myFT`/`oppFT`, `h1`/`oh1`), stub `bbQxTeamIds` to return the two team ids and `bb710CutoffMs` to return a fixed time after all rows, then load lines 3259–3591 and set `BB_LIVE_FORM_WINDOW = 10`. 2. Call `bb710BuildRecentFormComponents("ft", 10)`; expected `A.market.length === 10` and, for the example totals, a mean of 159. 3. Call `bb710BuildRecentFormComponents("h1", 10)`; expected `A.market.length === 10`. 4. Call `bb710BuildRecentFormComponents("ft", 5)`; expected `A.market.length === 5` (diagnostics unchanged). 5. Call `bb710FormSeries("ft", 5)`; expected 5 rows per side (unchanged). (f) Adjacent behaviour: run `node tests/run-strict-l20-tests.js`, `node tests/run-l20-core-tests.js` and `node tests/run-godfather-e2e-tests.js`; all must pass.
    * Improvement after the fix: Before: the recommender's recent FT projection for the example team uses 5 games (mean 160) while labelled "last10". After: it uses all 10 verified games (mean 159), the same window as the live projection, and the label is true.

Issue 8:
Name: H2H total and team-total qualification counts overtime points, so an overtime meeting can flip the Hard-mode H2H veto
1. [Medium] [CONFIRMED BUG] H2H total and team-total qualification counts overtime points, so an overtime meeting can flip the Hard-mode H2H veto

    * Location: >> index.html, `bb710H2H` line(s) 3996–4005 (full-game override at 4001–4004); row builder `bb710GateRowsFromGames` line(s) 3835, 3849–3851; consumers `bb710H2HQualification` line(s) 4336–4391 and `bb710Evaluate` line(s) 3097–3127; sibling `bb710H2HMargins` line(s) 4165–4210 (CLIENT-#13); design note line(s) 9657 (recorded decision D01)
    * Why it’s an issue: Classification CONFIRMED BUG, a conformance defect against the regulation-only design (D01, the DESIGN note at line 9657: "Use regulation scores … for predictions and probabilities … Never add OT points … to this model calculation"). (1) What the code does now: `bb710GateRowsFromGames` stores each H2H meeting's regulation score in `aFT`/`bFT` (from `g.scoreA`/`g.scoreB`, line 3835) and the full-game score, including overtime, in `aFull`/`bFull` (line 3849–3850). For the FT total, Team A total and Team B total markets, `bb710H2H` first takes the regulation value (line 4000), then replaces it with the full-game value whenever both full scores are known (line 4004: `if (hasFullA && hasFullB) v = … Number(e.aFull) + Number(e.bFull)`). (2) How it executes: after a prediction, the H2H qualification runs for every OVER/UNDER pick on `ft`, `team_a` and `team_b`: `bb710Evaluate` → `bb710H2HQualification(bb710H2H(mk), line, dir)` → PASS or FAIL. A FAIL is recorded as `H2H_SUPPORT_FAIL` / `hardVetoWouldApply`, which hides the pick in Hard mode (the default mode, lines 2896–2931). (3) What it should do: H2H meeting values must be regulation scores, exactly as the margin H2H already does under CLIENT-#13 (line 4196, which uses `aFT` and only falls back to `aFull` when the game had no overtime) and as the recent-form rows do (`bb710RegulationRows`, line 3268–3272). (4) Why it matters: an overtime meeting adds 10–20 points to that meeting's total, so a meeting that stayed under the line in regulation can be counted as OVER. That flips the hit count and therefore the PASS/FAIL veto that decides whether the pick is shown. The total and margin H2H gates for the same game also use two different score definitions. (5) Affected: the FT total, Team A total and Team B total H2H qualification, in every league with H2H data, and the PLAY/NO PLAY outcome in Hard and Strong modes. (6) Dependencies: `bb710H2HRequiredHits` (line 3004), `BB_710` (line 2873), `bbStrictFinite`.
    * Proof: Hand-computed, following the code. FT OVER 160.5 with three verified meetings, newest first: meeting 1 regulation 79–79 = 158, then overtime, final 85–85 = 170 (`aFT=79`, `bFT=79`, `aFull=85`, `bFull=85`, `ot=true`); meeting 2 regulation 162 (no overtime, `aFull`/`bFull` equal to the regulation scores); meeting 3 regulation 155 (no overtime). In `bb710H2H("ft")`, meeting 1: line 4000 gives `v = 158`; line 4004 sees both full scores and replaces `v` with 170. Meetings 2 and 3 give 162 and 155. `bb710H2HQualification([170, 162, 155], 160.5, "OVER")`: `c.over = 2`, `c.under = 1`, `decided = 3`, `requiredHits = bb710H2HRequiredHits(3) = min(max(2, 2), 3) = 2`, so `hits = 2 >= 2` gives PASS. With regulation scores the values are [158, 162, 155]: `hits = 1 < 2`, so FAIL, which is a Hard-mode veto. The overtime points alone turn a veto into a pass.
    * Damage to the engine: For any FT or team-total pick whose recent H2H meetings include an overtime game, the H2H qualification can pass a pick the regulation-only rule would veto, or veto one it would pass. In Hard mode this decides whether the pick is shown and played. How often this happens depends on the overtime rate in each league's H2H meetings and has not been measured.
    * Permanent fix: (a) index.html, `bb710H2H`, lines 4001–4005. (b) BEFORE:
```
if (kind === "f" && (mk === "ft" || mk === "team_a" || mk === "team_b")) {
const hasFullA = bbStrictFinite(e.aFull) && Number(e.aFull) >= 0;
const hasFullB = bbStrictFinite(e.bFull) && Number(e.bFull) >= 0;
if (hasFullA && hasFullB) v = mk === "team_a" ? Number(e.aFull) : mk === "team_b" ? Number(e.bFull) : Number(e.aFull) + Number(e.bFull); else if (e.ot === true || e.overtime === true) continue;
}
```
(c) AFTER:
```
if (kind === "f" && (mk === "ft" || mk === "team_a" || mk === "team_b")) {
const hasFullA = bbStrictFinite(e.aFull) && Number(e.aFull) >= 0;
const hasFullB = bbStrictFinite(e.bFull) && Number(e.bFull) >= 0;
/* Regulation-only (DESIGN note at bbApplyUnifiedSimulationToPick): v stays the regulation value from aFT/bFT. An overtime meeting whose regulation score cannot be told apart from the final is skipped. */
if (!(hasFullA && hasFullB) && (e.ot === true || e.overtime === true)) continue;
}
```
(d) Application steps: 1. Replace lines 4001–4005 as shown. 2. Change nothing else; `v` already holds the regulation value from line 4000. (e) Related items: `bb710H2HMargins` (CLIENT-#13) already follows this rule and is not touched. The quarter and 2H branches of `bb710H2H` already use regulation quarters. No test at this commit asserts the full-game value, so none needs updating. (f) Test procedure (network blocked): 1. In Node, load lines 2868–4018 with stubs for `bb710CutoffMs` (a fixed time after all meetings), `bb710H2HFromMs` (0), `bbH2HCurrentFixtureEventIds` (an empty `Set`), `bbH2HTargetPair` (`{verified: true, teamAId: "1", teamBId: "2"}`), `bbH2HExactTeamPair` (true), `bbH2HGateRowCompetitionVerified` (true), `bbH2HCanonicalGameFingerprint` (the meeting id), `bbParseEventTimeMs` (`Number`) and `bbEventStrictlyBeforeCutoff` (true). 2. Set `window.__h2hGateRows` to the three meetings from the Proof. Expected `bb710H2H("ft").map(r => r.value)` = `[158, 162, 155]`, and `bb710H2HQualification` of that series at 160.5 OVER gives status `"FAIL"`. 3. Change meeting 1 to `ot: true` with no `aFull`/`bFull`; expected: meeting 1 is skipped (2 values). 4. `bb710H2H("team_a")` on the original meetings; expected `[79, …]`, not `[85, …]`. (g) Adjacent behaviour: run `node tests/run-strict-l20-tests.js` and `node tests/run-godfather-e2e-tests.js`; all must pass.
    * Improvement after the fix: Before: H2H FT OVER 160.5 with meetings 158 (overtime, 170 final), 162 and 155 passes as 2 of 3. After: it is judged on regulation scores, 1 of 3, and fails the Hard-mode qualification, consistent with the regulation-only model and with the margin H2H gate.

Issue 9:
Name: Two different H2H required-hits rules veto the same pick in Hard mode, contradicting the single shared rule of CLIENT-#40
1. [Medium] [CONFIRMED BUG] Two different H2H required-hits rules veto the same pick in Hard mode, contradicting the single shared rule of CLIENT-#40

    * Location: >> index.html, `bb710H2HRequiredHits` line(s) 3004–3008; `bb710H2HQualification` line(s) 4353–4390; `bb710MarginQualification` line(s) 4437–4477; gate messages in `bb710ApplyGate` line(s) 4629, 4688; locked shared rule `bbH2HFinalRequired` line(s) 4703–4707 (CLIENT-#40); `bbH2HFinalEvaluate` line(s) 4960–5000; `bbH2HFinalGate` line(s) 5002–5056
    * Why it’s an issue: Classification CONFIRMED BUG. It is new evidence that the CLIENT-#40 fix ("Implement one shared fixed last-five H2H qualification rule") is not in effect for every H2H gate, because a second, different rule still vetoes picks. (1) What the code does now: in Hard mode both gates run on every OVER/UNDER, winner and handicap pick. Gate 1, `bb710ApplyGate` (called at line 40749), uses `bb710H2HQualification`/`bb710MarginQualification`. These count hits only over decided meetings (pushes removed) and require `bb710H2HRequiredHits(decided) = min(max(decided − 1, 2), 3)` hits. When fewer than 2 meetings are decided they return UNAVAILABLE and veto nothing. Gate 2, `bbH2HFinalGate`, uses `bbH2HFinalEvaluate`, which counts hits over all valid meetings (`obs.length`, pushes included as non-hits) and requires `bbH2HFinalRequired(obs.length) = min(n − 1, 3)`. (2) How it executes: prediction → `bb710ApplyGate` (line 40749), which forces NO PLAY on FAIL → `bbH2HFinalGate`, which forces NO PLAY on FAIL. A pick survives only if it passes both rules. (3) What it should do: one H2H qualification rule, the one CLIENT-#40 locks, applied once with one result. (4) Why it matters: the two rules disagree in both directions, so the effective rule is the stricter of the two for each case, and that is neither documented rule. The pick's two H2H records also contradict each other: `p.sevenTen.h2h` can say PASS while `p.h2hFinalGate` says FAIL, or the other way round, with different "needed" counts shown to the owner. (5) Affected: every pick on ft, h1, h2, quarter, team-total, winner and handicap markets that has at least 2 verified H2H meetings, in Hard and Strong modes. (6) Dependencies: `bb710H2H`, `bb710H2HMargins`, `bbH2HFinalObservations`, `forcePickNoPlayWithNote`.
    * Proof: Hand-computed, following the code. Case 1: two meetings, one supports and one does not. Gate 1: `decided = 2`, `requiredHits = min(max(1, 2), 3) = 2`, `hits = 1`, so FAIL and the pick becomes NO PLAY. Gate 2: `obs.length = 2`, `required = min(1, 3) = 1`, `hits = 1`, so PASS. Case 2: four meetings, two support, one does not, one is a push. Gate 1: `decided = 3`, `requiredHits = min(max(2, 2), 3) = 2`, `hits = 2`, so PASS. Gate 2: `obs.length = 4`, `required = min(3, 3) = 3`, `hits = 2`, so FAIL and the pick becomes NO PLAY. Case 3: three meetings, one supports, two are pushes. Gate 1: `decided = 1 < 2`, so UNAVAILABLE and no veto. Gate 2: `obs.length = 3`, `required = 2`, `hits = 1`, so FAIL. In each case the two gates give opposite verdicts for the same meetings and line.
    * Damage to the engine: Picks are vetoed by whichever rule happens to be stricter for that pattern of meetings. That is not the rule the owner locked, so some picks the locked rule would pass are hidden (Case 1), and the H2H verdict stored on the pick contradicts the final-gate verdict, which misleads the review of NO PLAY reasons. The number of affected picks has not been measured.
    * Permanent fix: (a) index.html, unlocked lines only: `bb710H2HRequiredHits` lines 3004–3008, `bb710H2HQualification` lines 4367–4389, `bb710MarginQualification` lines 4454–4474, and the two gate messages at lines 4629 and 4688. `bbH2HFinalRequired` (CLIENT-#40) is reused, not edited. (b) BEFORE, lines 3004–3008:
```
function bb710H2HRequiredHits(validMeetingCount) {
const n = Math.floor(Number(validMeetingCount));
if (!Number.isFinite(n) || n < BB_710.h2hMinMeetings || n > BB_710.h2hWindow) return NaN;
return Math.min(Math.max(n - 1, 2), BB_710.h2hRequiredHits);
}
```
AFTER:
```
function bb710H2HRequiredHits(validMeetingCount) {
/* One shared H2H rule (CLIENT-#40): the same required-hits count as the final H2H gate, over all valid meetings. */
return bbH2HFinalRequired(validMeetingCount);
}
```
BEFORE, lines 4367–4389 (in `bb710H2HQualification`):
```
if (decided < 2) return {
status: "UNAVAILABLE",
eligible: rows.length,
used: n,
hits: hits,
requiredHits: null,
pushes: c.push,
decided: decided,
vetoApplied: false,
reason: "FEWER_THAN_2_DECIDED_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED"
};
const requiredHits = bb710H2HRequiredHits(decided);
return {
status: hits >= requiredHits ? "PASS" : "FAIL",
eligible: rows.length,
used: n,
hits: hits,
requiredHits: requiredHits,
pushes: c.push,
decided: decided,
supportShare: hits / decided,
```
AFTER:
```
const requiredHits = bb710H2HRequiredHits(n);
return {
status: hits >= requiredHits ? "PASS" : "FAIL",
eligible: rows.length,
used: n,
hits: hits,
requiredHits: requiredHits,
pushes: c.push,
decided: decided,
supportShare: hits / n,
```
BEFORE, lines 4454–4474 (in `bb710MarginQualification`):
```
if (decided < 2) return {
status: "UNAVAILABLE",
eligible: rows.length,
used: n,
hits: hits,
requiredHits: null,
pushes: pushes,
decided: decided,
vetoApplied: false,
reason: "FEWER_THAN_2_DECIDED_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED"
};
const requiredHits = bb710H2HRequiredHits(decided);
return {
status: hits >= requiredHits ? "PASS" : "FAIL",
eligible: rows.length,
used: n,
hits: hits,
requiredHits: requiredHits,
pushes: pushes,
decided: decided,
supportShare: hits / decided,
```
AFTER:
```
const requiredHits = bb710H2HRequiredHits(n);
return {
status: hits >= requiredHits ? "PASS" : "FAIL",
eligible: rows.length,
used: n,
hits: hits,
requiredHits: requiredHits,
pushes: pushes,
decided: decided,
supportShare: hits / n,
```
In the two messages at lines 4629 and 4688, replace the text `push(es) excluded; support is measured over decided meetings only).` with `push(es) count as non-support, as in the final H2H gate).` (c) Application steps: 1. Edit lines 4688, 4629, 4454–4474 and 4367–4389 in that order, so earlier line numbers do not move. 2. Replace lines 3004–3008. (d) Related items: the inline self-tests that call `bb710ApplyGate` (lines 51426–51565) must still pass. The five-meeting cases keep their results, because for `n = 5` both formulas require 3. Any self-test that expects `FEWER_THAN_2_DECIDED_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED` must be changed to expect the final-gate verdict for the same meetings. (e) Test procedure (network blocked): 1. In Node, load lines 2868–5058 with the stubs listed for `bb710H2H` in its own test (cutoff, team pair, competition verification). 2. Case 1 meetings [OVER hit, OVER miss] at an OVER line: expected `bb710H2HQualification(...).status === "PASS"` and `bbH2HFinalEvaluate(...).status === "PASS"`, both with `requiredHits === 1`. 3. Case 2 meetings [hit, hit, miss, push]: expected both `"FAIL"` with `requiredHits === 3`. 4. Case 3 meetings [hit, push, push]: expected both `"FAIL"` with `requiredHits === 2`. 5. Five meetings with three hits: expected both `"PASS"` with `requiredHits === 3`. (f) Adjacent behaviour: run `node tests/run-strict-l20-tests.js` and `node tests/run-godfather-e2e-tests.js`, and run the page's inline self-test block with the network blocked; all must pass.
    * Improvement after the fix: Before: for two meetings with one hit the first gate vetoes and the second passes, and for four meetings with two hits and a push the first passes and the second vetoes. After: both gates apply the CLIENT-#40 rule over the same meetings and always return the same verdict and "needed" count.

Issue 10:
Name: Quarter trap sample and quarter model use at most 5 games per team, not the live Last-10 window
1. [Medium] [CONFIRMED BUG] Quarter trap sample and quarter model use at most 5 games per team, not the live Last-10 window

    * Location: >> index.html, `bbQxTeamGames` line(s) 7994–7996; constant `BB_QX.teamWindow` line(s) 7852; quarter model `bbQxModel` line(s) 8334, 8337; quarter trap sample `bbQxTrapSample` line(s) 10856 (box path, already 10) and 10882 (id path, 5); CLIENT-#193 note line(s) 19652; constant `BB_LIVE_FORM_WINDOW` line(s) 19653; consumer `bbTrapSample` line(s) 40477
    * Why it’s an issue: Classification CONFIRMED BUG, a conformance defect against recorded design decision D03, and new evidence that the CLIENT-#193 fix ("live Last-10 everywhere: one constant for projections, trap gates (bbTrapSample/bbSampleStats), … and quarter series") does not reach the quarter markets. (1) What the code does now: `bbQxTeamGames` returns at most `Math.min(5, limit)` games (line 7995), and every caller passes 5: the quarter model at lines 8334 and 8337, and the quarter trap sample at line 10882. The quarter trap sample's own fallback path, used when team ids cannot be resolved, fills up to `BB_LIVE_FORM_WINDOW` = 10 per team (line 10856). (2) How it executes: for any Q1–Q4, highest-quarter or lowest-quarter pick, `bbTrapSample` (line 40477) calls `bbQxTrapSample`. When the team ids resolve (the normal case), it collects at most 5 games per team. When they do not, it collects up to 10 from the fetched boxes. `bbQxModel` builds every team's quarter-share shape from the same 5-game lists (`gA`, `gB`, lines 8334–8337, then lines 8383–8384 and 8457–8460). (3) What it should do: under D03 the trap gates and quarter series use the same live Last-10 constant as the projection, so both paths should use up to `BB_LIVE_FORM_WINDOW` games per team. (4) Why it matters: the trap gates for quarter markets (which can turn a pick into NO PLAY) and the quarter-share shapes are computed on half the sample the owner ordered, and the same quarter trap gate uses a different window depending on whether team ids resolved. (5) Affected: every Q1–Q4, highest-quarter and lowest-quarter pick in four-period leagues (trap gate and quarter simulation shares). (6) Dependencies: `bbQxGame`, `bbQxSameComp`, `bbEventStrictlyBeforeCutoff`, `bbQxTeamShape`, `bbQxTeamScoringShape`, `BB_QX.minTeamGames` (5, the minimum, which stays unchanged).
    * Proof: Static code proof with a hand-computed example. Team A has 10 verified same-competition four-quarter games before the cutoff in the quarter index. `bbQxTrapSample("q1", asOf)` with resolved ids: line 10882 calls `bbQxTeamGames(idx, idA, 5, cutoffMs)`; line 7995 gives `_lim = max(1, min(5, floor(5))) = 5`; line 7996 returns the 5 newest games, so `perTeam.A.length = 5`. The same team with unresolved ids but 10 fetched boxes: line 10856 accepts values while `_pt.A.length < 10`, so `perTeam.A.length = 10`. Even if line 10882 passed 10, line 7995 would still cap the result at 5. Expected under D03: 10 games on both paths.
    * Damage to the engine: Quarter-market trap gates and quarter-share shapes use the 5 newest games instead of the live 10, contradicting the owner's live Last-10 order, and the quarter trap gate's window silently depends on whether team identity resolved. The resulting difference in quarter projections and gate outcomes has not been measured.
    * Permanent fix: (a) index.html: `BB_QX.teamWindow` line 7852, `bbQxTeamGames` line 7995, `bbQxModel` lines 8334 and 8337, `bbQxTrapSample` line 10882. (b) BEFORE, line 7852:
```
teamWindow: 5,
```
AFTER, line 7852:
```
teamWindow: 10,
```
BEFORE, line 7995:
```
var _lim = Math.max(1, Math.min(5, Math.floor(Number.isFinite(_requestedLimit) && _requestedLimit > 0 ? _requestedLimit : Number(BB_QX.teamWindow) || 5)));
```
AFTER, line 7995:
```
var _maxWin = typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10;
var _lim = Math.max(1, Math.min(_maxWin, Math.floor(Number.isFinite(_requestedLimit) && _requestedLimit > 0 ? _requestedLimit : Number(BB_QX.teamWindow) || _maxWin)));
```
BEFORE, line 8334:
```
var gA = _qxHaveIds ? bbQxTeamGames(idx, idA, 5, cutoffMs) : [], gB = _qxHaveIds ? bbQxTeamGames(idx, idB, 5, cutoffMs) : [];
```
AFTER, line 8334:
```
var gA = _qxHaveIds ? bbQxTeamGames(idx, idA, BB_LIVE_FORM_WINDOW, cutoffMs) : [], gB = _qxHaveIds ? bbQxTeamGames(idx, idB, BB_LIVE_FORM_WINDOW, cutoffMs) : [];
```
In line 8337, replace both `bbQxTeamGames(idx, idA, 5, cutoffMs)` and `bbQxTeamGames(idx, idB, 5, cutoffMs)` with the same calls using `BB_LIVE_FORM_WINDOW` in place of `5`. BEFORE, line 10882:
```
var _tgs = bbQxTeamGames(idx, id, 5, cutoffMs);
```
AFTER, line 10882:
```
var _tgs = bbQxTeamGames(idx, id, BB_LIVE_FORM_WINDOW, cutoffMs);
```
(c) Application steps: 1. Edit line 10882, then line 8337, then line 8334, then line 7995 (which becomes two lines), then line 7852, in that order. 2. Leave `BB_QX.minTeamGames` (5) and the `requiredPerTeam: 5` audit fields unchanged; they are minimums, not windows. (d) Related items: `BB_LIVE_FORM_WINDOW` is declared with `var` at line 19653 in a later script block, so it exists before any prediction runs (these functions run only during a prediction). OMEGA's code fingerprint list `ALLOW` (line 98908) covers functions such as these, so the change puts learned corrections on probation once, as with any engine code change. (e) Test procedure (network blocked): 1. In Node, build a quarter index stub holding 12 verified four-quarter games for team `ns::1` before the cutoff, all in the current competition, and stub `bbQxCurrentCompetitionIdentity` to match them. 2. Call `bbQxTeamGames(idx, "ns::1", BB_LIVE_FORM_WINDOW, cutoff)`; expected length 10, newest first. 3. Call `bbQxTeamGames(idx, "ns::1", 5, cutoff)`; expected length 5 (callers that ask for 5 still get 5). 4. Call `bbQxTrapSample("q1", asOf)` with ids resolving to that team and an opponent with 10 games; expected `__bbSampleAudit.teamAValid === 10`. (f) Adjacent behaviour: run `node tests/run-l20-core-tests.js`, `node tests/run-strict-l20-tests.js` and `node tests/run-godfather-e2e-tests.js`; all must pass.
    * Improvement after the fix: Before: with 10 verified games per team, the quarter trap sample and quarter shares use 5 per team (and 10 only when ids fail to resolve). After: both paths use the same 10 games per team as the live projection, as the owner ordered.

Issue 11:
Name: Manual-league team lookup is labelled "Player Lookup" and "Player A/B Name" although it takes basketball team names
1. [Low] [WRONG WORD] Manual-league team lookup is labelled "Player Lookup" and "Player A/B Name" although it takes basketball team names

    * Location: >> index.html, section `sofascoreManualSection` heading and labels, element IDs `ssTeamAName`, `ssTeamBName`, line(s) 14459, 14469, 14473, 14475, 14571, 14575, 14577
    * Why it’s an issue: Classification WRONG WORD. (1) What the page shows now: the manual-league section (shown for leagues fetched through SofaScore by hand) is titled "🔍 Player Lookup", its inputs are labelled "Player A Name (Home)" and "Player B Name (Away)", and their placeholders and accessible names read "Player / Team A" and "Player / Team B". (2) How it is reached: the user selects a manual (SofaScore) league; the section `sofascoreManualSection` becomes visible with this text. (3) What it should say: the inputs hold basketball team names and team ids. The search button beside them already says "Search basketball team" (line 14513), and the code that reads `ssTeamAName`/`ssTeamBName` treats them as team names (for example `bbQxTeamIds`, line 10681). (4) Why it matters: "Player" is the wrong word for a team-based basketball engine. It suggests player props or individual players, which the engine does not model, and screen-reader users hear "Player / Team A name". (5) Affected: the manual SofaScore section of the prediction screen. (6) Dependencies: none; the change is text only.
    * Proof: Static code proof. Line 14459 renders the heading text "🔍 Player Lookup"; lines 14469 and 14571 render `<label>Player A Name (Home)</label>` and `<label>Player B Name (Away)</label>`; lines 14473/14475 and 14575/14577 set `placeholder="Player / Team A"`, `aria-label="Player / Team A name"` and the Team B equivalents. Line 14513 on the same section's button reads `title="Search basketball team"`, and line 10681 reads `ssTeamAName` as the Team A name for team-identity resolution.
    * Damage to the engine: No calculation is affected. The manual-league screen mislabels its team inputs as player inputs.
    * Permanent fix: (a) index.html, lines 14459, 14469, 14473, 14475, 14571, 14575, 14577. (b) BEFORE / AFTER, each line exactly: line 14459 `🔍 Player Lookup` → `🔍 Team Lookup`; line 14469 `<label>Player A Name (Home)</label>` → `<label>Team A Name (Home)</label>`; line 14473 `placeholder="Player / Team A"` → `placeholder="Team A"`; line 14475 `aria-label="Player / Team A name"` → `aria-label="Team A name"`; line 14571 `<label>Player B Name (Away)</label>` → `<label>Team B Name (Away)</label>`; line 14575 `placeholder="Player / Team B"` → `placeholder="Team B"`; line 14577 `aria-label="Player / Team B name"` → `aria-label="Team B name"`. (c) Application steps: 1. Replace the seven texts exactly as listed. 2. Change no id or attribute name. (d) Related items: none; no script reads these texts. (e) Test procedure (network blocked): 1. Run `grep -n "Player" index.html` restricted to lines 14455–14700; expected: no match. 2. Run `node tests/run-inline-script-syntax.js` and `node tests/run-godfather-e2e-tests.js`; expected: all pass. (f) Adjacent behaviour: the ids `ssTeamAName`, `ssTeamBName`, `ssTeamAId`, `ssTeamBId` are unchanged, so every script that reads them behaves as before.
    * Improvement after the fix: Before: the manual-league section reads "Player Lookup" with "Player A Name (Home)". After: it reads "Team Lookup" with "Team A Name (Home)" and "Team B Name (Away)", matching what the inputs hold and the button beside them.

Issue 12:
Name: Team A and Team B history inputs share identical accessible names, so screen readers cannot tell the teams apart
1. [Low] [CLARITY] Team A and Team B history inputs share identical accessible names, so screen readers cannot tell the teams apart

    * Location: >> index.html, Team A and Team B history inputs (`aria-label` attributes), element IDs and line(s): aFTScored 14803, aFTAllowed 14804, a1HScored 14814, a1HAllowed 14815, a2HScored 14826, a2HAllowed 14827, aQ1Scored 14840, aQ1Allowed 14841, aQ2Scored 14850, aQ2Allowed 14851, aQ3Scored 14860, aQ3Allowed 14861, aQ4Scored 14870, aQ4Allowed 14871, bFTScored 14884, bFTAllowed 14885, b1HScored 14895, b1HAllowed 14896, b2HScored 14907, b2HAllowed 14908, bQ1Scored 14921, bQ1Allowed 14922, bQ2Scored 14931, bQ2Allowed 14932, bQ3Scored 14941, bQ3Allowed 14942, bQ4Scored 14951, bQ4Allowed 14952
    * Why it’s an issue: Classification CLARITY (accessibility wording). (1) What the markup does now: each of the 14 Team A history inputs listed above carries exactly the same `aria-label` as its Team B counterpart, for example `aFTScored` and `bFTScored` are both "FT Scored (Last 10)", and `aQ3Allowed` and `bQ3Allowed` are both "Q3 Allowed (Last 10)". (2) How it is reached: a screen reader (for example VoiceOver on the owner's iPhone) announces an input by its accessible name, which the `aria-label` attribute sets. (3) What it should do: every input's accessible name must identify the team it belongs to. (4) Why it matters: the 28 inputs feed the projection, and a user who relies on the accessible name cannot tell whether a "FT Scored (Last 10)" field belongs to Team A or Team B, so values can be entered for the wrong team. Of the 102 labelled inputs in the prediction form, these 28 are the only ones whose accessible names are not unique. (5) Affected: the Team A and Team B history sections of the prediction form. (6) Dependencies: none; no script reads these `aria-label` values.
    * Proof: Static code proof. A scan of every `<input … id="…" … aria-label="…">` between lines 13973 and 15228 finds 102 labelled inputs, of which 14 `aria-label` values occur twice: each Team A history input listed in Location shares its value with the Team B input of the same suffix (`aFTScored`/`bFTScored` "FT Scored (Last 10)", …, `aQ4Allowed`/`bQ4Allowed` "Q4 Allowed (Last 10)").
    * Damage to the engine: No calculation is affected. The form's accessible names are ambiguous for 28 inputs that feed the projection.
    * Permanent fix: (a) index.html, the 28 inputs listed in Location. (b) BEFORE / AFTER rule, applied to each listed input and to nothing else: for an input whose id starts with `a`, replace `aria-label="<text>"` with `aria-label="Team A <text>"`; for an input whose id starts with `b`, replace it with `aria-label="Team B <text>"`. Example, line 14803: BEFORE `aria-label="FT Scored (Last 10)"`, AFTER `aria-label="Team A FT Scored (Last 10)"`; line 14884: BEFORE `aria-label="FT Scored (Last 10)"`, AFTER `aria-label="Team B FT Scored (Last 10)"`. (c) Application steps: 1. Apply the rule to the 28 listed lines. 2. Change no id, placeholder or visible label. (d) Related items: the home/away variants (for example `aFTScoredHome`) already carry distinct names ("Home FT …"/"Away FT …") and are not changed. (e) Test procedure (network blocked): 1. Re-run the same scan of `<input>` `aria-label` values between lines 13973 and 15228; expected: 102 labelled inputs, every value unique. 2. Run `node tests/run-inline-script-syntax.js` and `node tests/run-godfather-e2e-tests.js`; expected: all pass. (f) Adjacent behaviour: no script reads `aria-label`, so the engine behaves exactly as before.
    * Improvement after the fix: Before: VoiceOver announces "FT Scored (Last 10)" for both teams' FT scored fields. After: it announces "Team A FT Scored (Last 10)" and "Team B FT Scored (Last 10)", so every history field names its team.

Issue 13:
Name: H2H input section is headed "H2H TEST" in the production prediction form
1. [Low] [WRONG WORD] H2H input section is headed "H2H TEST" in the production prediction form

    * Location: >> index.html, section `h2hSection` heading, line(s) 14963
    * Why it’s an issue: Classification WRONG WORD. (1) What the page shows now: the head-to-head input section of the prediction form (element `h2hSection`, shown on every prediction) is headed "H2H TEST". (2) How it is reached: the user opens the app; the section is visible in the main form under the Team A and Team B history sections. (3) What it should say: the section holds the live H2H inputs that feed the projection and the H2H qualification gates, so its heading should name what it is, as the sibling headings do ("Team A - Overall", "Team B - Overall", "Market Lines"). (4) Why it matters: "TEST" tells the owner that the section is a test or a draft, when its values decide real predictions and the Hard-mode H2H veto. (5) Affected: the prediction form. (6) Dependencies: none; no script reads the heading text.
    * Proof: Static code proof. Line 14963 holds the text node `H2H TEST` inside `<h3>` of `<div class="section" id="h2hSection">` (line 14961); the labels below it ("Last 5 H2H FT Scored", lines 14969–14970) are the live H2H inputs `aFTH2H`/`bFTH2H` that `bb710BoxFallback`, `bbH2HFinalManual` and the projection read.
    * Damage to the engine: No calculation is affected. The heading misdescribes a live input section as a test.
    * Permanent fix: (a) index.html, line 14963. (b) BEFORE: `H2H TEST`. (c) AFTER: `Head-to-Head (H2H)`. (d) Application steps: 1. Replace the single text line 14963. (e) Related items: none. (f) Test procedure (network blocked): 1. Run `grep -n "H2H TEST" index.html`; expected: no match. 2. Run `node tests/run-godfather-e2e-tests.js`; expected: all pass. (g) Adjacent behaviour: the `h2hAutoTag` span on the following lines is untouched, so the "✅ Auto-filled" indicator still appears.
    * Improvement after the fix: Before: the live H2H section is headed "H2H TEST". After: it is headed "Head-to-Head (H2H)", consistent with the other section headings.

Issue 14:
Name: SofaScore Last-10 store read-back compares the 10-game store with every fetched game, so it reports "persistence failed" on almost every fetch
1. [Medium] [CONFIRMED BUG] SofaScore Last-10 store read-back compares the 10-game store with every fetched game, so it reports "persistence failed" on almost every fetch

    * Location: >> index.html, `ssBuildTeamHistory` (SofaScore path) line(s) 16449–16475 (expected-id list at 16472–16473), debug message line(s) 16491–16497, state write line(s) 16485–16489; store module BB-HIST-LAST20-V1 `MAX_WINDOW` line(s) 117023, `recordGames` truncation line(s) 117115, `getWindow` line(s) 117119–117122
    * Why it’s an issue: Classification CONFIRMED BUG. (1) What the code does now: after building a team's history from SofaScore events, `ssBuildTeamHistory` records every accepted game (`games`, all finished games of the fixture's competition before the cutoff, across seasons) into the `BBLast10` store (line 16449). The store keeps only the newest `MAX_WINDOW` = 10 games per team (line 117115). The code then reads the store back (line 16469) and requires every id in `games` to be present (lines 16472–16473: `_l10Expected = games.map(...)`, `every(id => readBackIds.indexOf(id) >= 0)`). (2) How it executes: entry point "Fetch Stats" on a manual SofaScore league → `ssProcessTeamEvents` (line 16046) → `ssBuildTeamHistory`. Whenever more than 10 games are accepted, which is the normal case because SofaScore returns a team's recent event pages, the check is false. `_bbL10Store.ok` is set to false with the error "read-back window does not contain every verified window game" (line 16474), the state is written to `window.__bbL10StoreState["Team A"]`/`["Team B"]` (line 16486), and `engineDebug("BBLast10 persistence failed (SofaScore path)")` fires (line 16492). (3) What it should do: as its own error text says, the read-back must check the verified window, namely the 10 games of the strict current-season window `_bbWindow` (line 16277), which is exactly what the store is meant to hold. (4) Why it matters: every SofaScore fetch reports a persistence failure that did not happen, which hides real persistence failures among false ones and puts a false failure status into the diagnostics the owner uses to judge whether the Last-10 inputs were stored. (5) Affected: every manual SofaScore league fetch, the debug log, and the Last-10 store status in `window.__bbL10StoreState`. (6) Dependencies: `BBLast10.recordGames`, `BBLast10.getWindow`, `bbStrictL10Window`.
    * Proof: Executed. Script `evidence/l10-readback.js` loads the real store module from index.html lines 117020–117187 (BB-HIST-LAST20-V1) into a Node `vm` with a stub localStorage. It records 25 accepted games for one team (12 current-season, 13 previous-season, newest first, built exactly as lines 16449–16461 map them), then reproduces the check of lines 16469–16473. Output: `recordGames ok=true size=10 | getWindow length=10 | games accepted=25`; `line-16473 check (all games in read-back): false -> _bbL10Store.ok=false`; `same check against the strict 10-game window: true`. Expected: `_bbL10Store.ok=true`, because the write and the read-back both succeeded and the store holds exactly the verified window.
    * Damage to the engine: On every manual SofaScore fetch with more than 10 accepted games, the Last-10 store is reported as failed in `window.__bbL10StoreState` and in the debug log, although the write succeeded. This makes the persistence diagnostics useless for SofaScore leagues. No prediction value is changed, because no gate reads this status.
    * Permanent fix: (a) index.html, `ssBuildTeamHistory`, line 16472. (b) BEFORE:
```
const _l10Expected = games.map(g => String(g.eventId));
```
(c) AFTER:
```
const _l10Expected = _bbWindow.map(g => String(g.eventId));
```
(d) Application steps: 1. Replace line 16472 as shown. 2. Change nothing else: the full `games` pool is still recorded, so the store keeps its newest 10 games, and the read-back now checks the 10 games of the verified window. (e) Related items: when the strict window is empty (`NO_CURRENT_SEASON_GAMES` or `CURRENT_SEASON_INCOMPLETE`), `_l10Expected` is empty and the check passes trivially; the window status itself is already reported in `out.strictL10`, so no other change is needed. (f) Test procedure (network blocked): 1. Run `evidence/l10-readback.js` against the edited logic (replace `games.map` with the strict window ids, as the script's last line already does); expected `true`. 2. Run `node tests/run-l20-core-tests.js`, `node tests/run-last20-tests.js` and `node tests/run-strict-l20-tests.js`; expected: all pass. (g) Adjacent behaviour: the ESPN and provider paths (`bbPersistL10WindowESPN`, line 15970) use their own read-back and are not changed.
    * Improvement after the fix: Before: a SofaScore fetch that accepts 25 games logs "BBLast10 persistence failed (SofaScore path)" and stores `ok: false`, although the store holds the correct 10 games. After: the same fetch reports `ok: true`, and a "persistence failed" status appears only when the verified window really did not reach the store.

Issue 15:
Name: Three Ukrainian league keys share SofaScore tournament id 2162, so the ACBU Superleague locks to another league's games
1. [Medium] [UNPROVEN] Three Ukrainian league keys share SofaScore tournament id 2162, so the ACBU Superleague locks to another league's games

    * Location: >> index.html, `SOFA_LEAGUE_MATCH` entries `ukraine_acbu_superleague` line(s) 17930–17935, `ukraine_fbu_superleague` line(s) 17936–17941 and `ukraine_superleague` line(s) 18596 onward; competition lock `ssResolveCompetition` line(s) 16720–16754; league options line(s) 14349–14351; docs/engine-overhaul/STEP-2-LEAGUE-COVERAGE-MATRIX.md line(s) 309–310
    * Why it’s an issue: This is an UNPROVEN observation: the code path is proven, but which league id 2162 really is has not been checked against SofaScore. (1) What the code does now: the league picker offers three Ukrainian entries, "Ukraine - ACBU Superleague", "Ukraine - FBU Superleague" and "Ukraine - Superleague" (lines 14349–14351), and the Sportradar mapping recorded for the first two uses two different tournament ids, 2400 and 2384 (coverage matrix lines 309–310). The SofaScore table, however, gives all three keys the same unique-tournament id 2162 (`ids: [ 2162 ]` at lines 17931 and 17937, `ids: [ "2162" ]` for `ukraine_superleague`, whose name tokens are "superleague", "super league" and "fbu"). The tokens of `ukraine_superleague` indicate that 2162 is the FBU Superleague, which makes the ACBU entry the one that points at another league's tournament. (2) How it executes: on the SofaScore path, `ssResolveCompetition` (line 16720) reads `SOFA_LEAGUE_MATCH[key].ids`, keeps only the pasted or fetched games whose unique-tournament id is in that list (lines 16723–16728), and locks the fixture's competition to it (`source: "league-id"`, line 16742). The same id is therefore locked for all three keys, and the team's Last-10 and H2H history for that path is filtered to tournament 2162 whichever Ukrainian league is selected. (3) What it should do: each league key must map to its own SofaScore tournament, so that the exact-competition rule (D04: "only games of the same competition … count") holds. (4) Why it matters: for whichever league 2162 is not, the engine either finds no games (if the teams never played in 2162) and reports `league-id-absent`, or, if a club appears in both, builds its window from the other league's games. (5) Affected: the two Ukrainian superleague keys on the SofaScore path. (6) Dependencies: `ssCompetitionCounts`, `ssYouthCandidateAgrees`, `getSofaUniqueTournamentIdForLeague` (line 16892, which also returns 2162 for both keys).
    * Proof: UNPROVEN. Proven by static code proof: lines 17931 and 17937 both read `ids: [ 2162 ]`, and the `ukraine_superleague` entry reads `ids: [ "2162" ]`, while the token rules differ ("acbu superleague" vs "fbu superleague") and the Sportradar ids differ (2400 vs 2384, coverage matrix lines 309–310). `ssResolveCompetition` matches on `ids` before tokens (lines 16722–16754), so for both keys the lock is to 2162, and `getSofaUniqueTournamentIdForLeague` returns "2162" for all three (line 16895). Not proven: which of the two leagues SofaScore tournament 2162 actually is, and the correct id of the other. To confirm: read the SofaScore unique-tournament name for id 2162 (`/unique-tournament/2162`) and search SofaScore for the other league's unique tournament; with the network blocked in scratch, the effect can be shown by calling `ssResolveCompetition("ukraine_acbu_superleague", eventsA, eventsB)` and `ssResolveCompetition("ukraine_fbu_superleague", eventsA, eventsB)` on the same events and observing the same id for both.
    * Damage to the engine: If confirmed, manual (SofaScore) predictions for one of the two Ukrainian leagues use the wrong competition's games, or no games, for the Last-10 and H2H inputs. How often these leagues are used has not been measured.
    * Permanent fix: No replacement code is given, because this observation is UNPROVEN. What must be verified first, and how: 1. Look up SofaScore unique tournament 2162 and note its exact name. 2. Find the SofaScore unique-tournament id of the other Ukrainian league. 3. Then set each entry's `ids` to its own verified id (or to `[]` for a league SofaScore does not list), and correct coverage-matrix lines 309–310 to match. 4. Test with the network blocked: `ssResolveCompetition` must return different ids for the two keys on the same events.
    * Improvement after the fix: Before: all three Ukrainian league keys lock the SofaScore competition to tournament 2162. After (once verified and fixed): each key locks to its own league, so the Last-10 and H2H inputs come only from the selected competition.

Issue 16:
Name: Exported SofaScore history self-test calls an undefined function and asserts the retired Last-5 output
1. [Low] [DEAD CODE] Exported SofaScore history self-test calls an undefined function and asserts the retired Last-5 output

    * Location: >> index.html, `ssSofaCanonicalHistorySelfTest` and its export `window.ssSofaCanonicalHistorySelfTest`, line(s) 18908–18978 (calls at 18953, 18965, 18967; assertions at 18954, 18956, 18966)
    * Why it’s an issue: Classification DEAD CODE: the function is never called by the engine or the test suite, and it cannot run successfully. (1) What the code does now: `ssSofaCanonicalHistorySelfTest` is published on `window` (line 18978) as a console self-test. It calls `ssProcessTeamEvents_LEGACY(...)` three times (lines 18953, 18965, 18967), a function that is defined nowhere in index.html or any other file of the repository. Its assertions also expect the retired 5-game output (`stats.overallGameRows5.length === 5`, "Last-5 display", lines 18954, 18956, 18966). (2) How it executes: only by hand, by typing `ssSofaCanonicalHistorySelfTest()` in the browser console; it then throws `ReferenceError: ssProcessTeamEvents_LEGACY is not defined` at line 18953. (3) What it should do: a published self-test must either test the live code (`ssProcessTeamEvents`, which now builds the strict Last-10 window) or not exist. (4) Why it matters: anyone who runs it to check the SofaScore history path gets an exception instead of a verdict, and its "Last-5" expectations describe behaviour the owner retired (D03). (5) Affected: the console diagnostics only. (6) Dependencies: none; no code reads the function.
    * Proof: Static code proof. A search of all 85 tracked files for `ssProcessTeamEvents_LEGACY` finds only the three call sites at lines 18953, 18965 and 18967, and no declaration. A search for `ssSofaCanonicalHistorySelfTest` finds only its declaration (line 18908) and its `window` export (line 18978); no code and no test in `tests/` calls it. Calling it therefore reaches line 18953 and throws `ReferenceError`. Confirmed in the real page: `evidence/browser/run-eval.js` with `evidence/browser/t3.js` (headless Chromium, every non-`file://` request aborted) reports `ssSofaCanonicalHistorySelfTest => {"threw": "ssProcessTeamEvents_LEGACY is not defined"}` (`evidence/browser/selftests-shipped.out`).
    * Damage to the engine: No prediction is affected. A published diagnostic is broken and describes a retired window size.
    * Permanent fix: (a) index.html, lines 18908–18978. (b) BEFORE: the whole function `function ssSofaCanonicalHistorySelfTest() { … }` from line 18908 to line 18977, and line 18978 `window.ssSofaCanonicalHistorySelfTest = ssSofaCanonicalHistorySelfTest;`. (c) AFTER: delete lines 18908–18978 entirely. The two other SofaScore self-tests directly above it (`ssSofaCompetitionIdentitySelfTest`, `ssSofaEventNormalizationSelfTest`) test live functions and stay. (d) Application steps: 1. Delete lines 18908–18978. (e) Related items: none; nothing references the function. (f) Test procedure (network blocked): 1. Run `grep -n "ssProcessTeamEvents_LEGACY\|ssSofaCanonicalHistorySelfTest" index.html`; expected: no match. 2. Run `node tests/run-inline-script-syntax.js`; expected: every inline script still parses. (g) Adjacent behaviour: run `node tests/run-godfather-e2e-tests.js`; expected: all pass.
    * Improvement after the fix: Before: `ssSofaCanonicalHistorySelfTest()` throws `ReferenceError` and expects 5-game windows. After: no broken self-test is published, and the remaining SofaScore self-tests all run against live code.

Issue 17:
Name: recencyDecay and schedStrengthWeight settings are described as covering the newest five games, but the live code applies them across all ten
1. [Low] [CLARITY] recencyDecay and schedStrengthWeight settings are described as covering the newest five games, but the live code applies them across all ten

    * Location: >> index.html, `TUNABLE_PARAM_REGISTRY.recencyDecay.description`, line(s) 19864; `TUNABLE_PARAM_REGISTRY.schedStrengthWeight.description`, line(s) 19904; rendered by the learner configuration table line(s) 97548; live resolver `bbResolveRecencyWeights` line(s) 31479–31489 (CLIENT-#194, read only)
    * Why it’s an issue: Classification CLARITY. (1) What the text says now: the registry entry for the learner-tunable setting `recencyDecay` describes it as "Positional recency decay across the newest five games (weight = decay^age, newest first)". (2) How it executes: `bbResolveRecencyWeights` (CLIENT-#194, the owner order of 2026-12-14) reads `recencyDecay` and returns `Array.from({ length: BB_LIVE_FORM_WINDOW }, (_, i) => Math.pow(d, i))`, that is ten weights, one for each game of the live Last-10 window (line 31488). (3) What it should say: the description must match the resolver: the decay applies to all ten games of the live window. (4) Why it matters: the Autonomous Learner's configuration table prints each tunable's `description` next to its value (line 97548, `bbALEscape(p.description)`), so anyone reviewing or approving a learned `recencyDecay` value is told it affects five games when it affects ten. The CLIENT-#194 note itself records that the five-entry version was a bug ("games 6–10 got weight 1"). The same stale scope appears in `schedStrengthWeight` (line 19904: "Schedule-strength tilt of the newest-five scored mean"): its consumer `bbScheduleStrengthGameWeights` (line 31490, CLIENT-I28, read only) builds one weight per row of `overallGameRows5`, and that field holds the whole Last-10 row set (line 16362, `overallGameRows5: overallRows`), so the tilt covers up to ten games. (5) Affected: the documentation of two learner-tunable settings. (6) Dependencies: `getTunableParam("recencyDecay", …)`, `BB_LIVE_FORM_WINDOW` (line 19653).
    * Proof: Static code proof. Line 19864 reads `description: "Positional recency decay across the newest five games (weight = decay^age, newest first). …"`. Lines 31484–31488 read `const decay = … getTunableParam("recencyDecay", league, marketSilo) …; return Array.from({ length: BB_LIVE_FORM_WINDOW }, (_, i) => Math.pow(d, i));` with `BB_LIVE_FORM_WINDOW = 10` (line 19653), so a decay of 0.9 produces the ten weights 1, 0.9, 0.81, …, 0.387.
    * Damage to the engine: No calculation is affected. Both settings' documented scope is wrong by half the window.
    * Permanent fix: (a) index.html, line 19864. (b) BEFORE: `description: "Positional recency decay across the newest five games (weight = decay^age, newest first). 1.0 preserves the equal-per-game policy; only the learner may lower it, within these hard bounds and only with verified evidence.",` (c) AFTER: `description: "Positional recency decay across the ten games of the live Last-10 window (weight = decay^age, newest first; see bbResolveRecencyWeights). 1.0 preserves the equal-per-game policy; only the learner may lower it, within these hard bounds and only with verified evidence.",` Second edit, line 19904. BEFORE: `description: "Schedule-strength tilt of the newest-five scored mean: per-game weight = …` AFTER: `description: "Schedule-strength tilt of the Last-10 scored mean: per-game weight = …` (only the words "newest-five" become "Last-10"; the rest of the line is unchanged). (d) Application steps: 1. Replace line 19864 as shown. 2. In line 19904 replace "newest-five" with "Last-10". (e) Related items: the `recencyWeights` description at line 19854 sits inside the superseded 2026-12-03 design lock (line 19846) and is not changed here. (f) Test procedure (network blocked): 1. Run `node tests/run-inline-script-syntax.js`; expected: all inline scripts parse. 2. In Node, load the registry and confirm `TUNABLE_PARAM_REGISTRY.recencyDecay.description` contains "ten games" and `TUNABLE_PARAM_REGISTRY.schedStrengthWeight.description` contains "Last-10". (g) Adjacent behaviour: run `node tests/run-l20-core-tests.js`; expected: all pass (no value or bound changed).
    * Improvement after the fix: Before: both settings claim to act on the newest five games while the engine acts on ten. After: the descriptions state the ten-game scope that `bbResolveRecencyWeights` and `bbScheduleStrengthGameWeights` actually apply.

Issue 18:
Name: Global per-market tunable overrides are reported as persisted but are dropped on save and lost on reload (latent behind the overhaul freeze)
1. [Low] [CONFIRMED BUG] Global per-market tunable overrides are reported as persisted but are dropped on save and lost on reload (latent behind the overhaul freeze)

    * Location: >> index.html, `saveTunableParamRegistryOverrides` line(s) 20296–20311; `loadTunableParamRegistryOverrides` line(s) 20261–20295 (reads `marketOverrides` at 20271–20285); `setTunableParam` global per-market branch line(s) 20679–20685 and success log line(s) 20691–20697; freeze gate check line(s) 20606–20612; gate constant `ENABLED` line(s) 1656
    * Why it’s an issue: Classification CONFIRMED BUG, currently latent. (1) What the code does now: `setTunableParam(key, value, null, verifiedAt, market)` with no league but a market (lines 20679–20685) stores the value in `TUNABLE_PARAM_REGISTRY[key].marketOverrides[market]` and calls `saveTunableParamRegistryOverrides()`. That function writes only `value` and `lastVerifiedAt` for each key (lines 20300–20303), so the market override is not written. `setTunableParam` nevertheless logs "setTunableParam persisted" and returns `true`. On the next page load, `loadTunableParamRegistryOverrides` looks for `stored[key].marketOverrides` (line 20271), finds none, and the override is gone. (2) How it executes: it is reached only when `setTunableParam` passes the overhaul freeze gate (lines 20606–20612). At this commit the gate is installed with `ENABLED = true` (line 1656) and `allowsMutation()` returns false, so every call is refused before line 20614; the defect is latent and becomes live as soon as the freeze is lifted. (3) What it should do: a value reported as persisted must be written; the save must include `marketOverrides`, which the load already expects. (4) Why it matters: when the freeze is lifted, a learned per-market setting would apply only until the next reload and then silently revert, while the debug log claims it was persisted. (5) Affected: every global (non-league) per-market tunable change once the freeze is lifted. (6) Dependencies: `bbClampRegistryValue`, `TUNABLE_PARAM_REGISTRY_STORAGE_KEY` (`BB_TUNABLE_PARAM_REGISTRY_V1`).
    * Proof: Static code proof. Line 20683 `entry.marketOverrides[marketKey] = { value: clampedValue, lastVerifiedAt: stamp };`, then line 20685 `saveTunableParamRegistryOverrides();`. Lines 20299–20304 build `out[key] = { value: …, lastVerifiedAt: … }` only. Line 20305 writes that object. On reload, line 20271 tests `stored[key].marketOverrides`, which is undefined, so lines 20272–20284 never run. Lines 20691–20697 log "setTunableParam persisted" and line 20697 returns `true`. The league-scoped branch (lines 20660–20677) saves `marketOverrides` correctly through `saveTunableParamLeagueOverrides`, which shows the intended behaviour.
    * Damage to the engine: None today, because the freeze gate blocks every `setTunableParam` call. Once the freeze is lifted, global per-market learned settings would silently revert on every reload while being reported as persisted.
    * Permanent fix: (a) index.html, `saveTunableParamRegistryOverrides`, lines 20300–20303. (b) BEFORE:
```
out[key] = {
value: TUNABLE_PARAM_REGISTRY[key].value,
lastVerifiedAt: TUNABLE_PARAM_REGISTRY[key].lastVerifiedAt
};
```
(c) AFTER:
```
out[key] = {
value: TUNABLE_PARAM_REGISTRY[key].value,
lastVerifiedAt: TUNABLE_PARAM_REGISTRY[key].lastVerifiedAt
};
if (TUNABLE_PARAM_REGISTRY[key].marketOverrides && typeof TUNABLE_PARAM_REGISTRY[key].marketOverrides === "object") out[key].marketOverrides = TUNABLE_PARAM_REGISTRY[key].marketOverrides;
```
(d) Application steps: 1. Replace lines 20300–20303 as shown. (e) Related items: the built-in default `marketOverrides` of `fatigueMarketScale` (lines 20206–20230) will now also be written; `loadTunableParamRegistryOverrides` merges stored overrides over the built-in ones (lines 20281–20284), so the stored copy equals the default and nothing changes. (f) Test procedure (network blocked): 1. In Node, load lines 19675–20700 with a stub localStorage and a freeze gate stub whose `allowsMutation()` returns true. 2. Call `setTunableParam("homeCourtFormWeight", 0.4, null, undefined, "h1")`; expected `true`. 3. Reload the module from the same stub storage (run `loadTunableParamRegistryOverrides()` on a fresh registry); expected `TUNABLE_PARAM_REGISTRY.homeCourtFormWeight.marketOverrides.h1.value === 0.4`. (g) Adjacent behaviour: with the real freeze gate (`ENABLED = true`), `setTunableParam` must still return `false` before any write; run `node tests/run-godfather-e2e-tests.js`; expected: all pass.
    * Improvement after the fix: Before: a global per-market override is lost on reload although it was logged as persisted. After: it is saved with the registry and restored on reload, matching what the load function already expects.

Issue 19:
Name: Tuner proposal apply can never succeed because both save functions return undefined and are treated as failures (latent behind the overhaul freeze)
1. [Low] [CONFIRMED BUG] Tuner proposal apply can never succeed because both save functions return undefined and are treated as failures (latent behind the overhaul freeze)

    * Location: >> index.html, `applyTunerProposal` persist check line(s) 21189–21191 and rollback check line(s) 21136; `saveTunableParamRegistryOverrides` line(s) 20296–20311; `saveTunableParamLeagueOverrides` line(s) 20360–20368; freeze gate line(s) 21003–21012
    * Why it’s an issue: Classification CONFIRMED BUG, currently latent. (1) What the code does now: after writing the promoted values, `applyTunerProposal` runs `if (!saveTunableParamRegistryOverrides() || !saveTunableParamLeagueOverrides()) throw new Error("Failed to persist tunable parameter state");` (lines 21189–21191). Neither save function has a `return` statement: both only call `localStorage.setItem` inside `try { … } catch { engineDebug(…) }` (lines 20297–20310 and 20361–20367), so both return `undefined`, and `!undefined` is `true`. The apply therefore always throws, even when both writes succeeded. The `catch` then calls `rollback()`, whose own check on line 21136 uses the same expression, sets `_rbOk = false`, and the call returns `{ ok: false, reason: "Failed to persist tunable parameter state (rollback incomplete — parameters and audit-trail metadata may be inconsistent)", rollbackFailed: true }`. (2) How it executes: through the Configs panel buttons `applyTunerProposalFromUI` / `applyGridProposalFromUI` (lines 21269–21313). At this commit the overhaul freeze gate (lines 21003–21012, `ENABLED = true` at line 1656) refuses every call first, so the defect is latent; it becomes live as soon as the freeze is lifted. (3) What it should do: the save functions must report whether the write succeeded, so that a successful apply succeeds and a real storage failure rolls back. (4) Why it matters: once unfrozen, every tuner or grid proposal the owner approves would be reported as failed with a frightening "rollback incomplete … may be inconsistent" message, although nothing failed, and no proposal could ever be applied. (5) Affected: the tuner and configuration-grid apply flows. (6) Dependencies: `setTunableParam` (lines 20605–20698) calls the same save functions but ignores their result, so it is unaffected.
    * Proof: Static code proof. Lines 20296–20311: `function saveTunableParamRegistryOverrides() { try { … localStorage.setItem(…); } catch (e) { engineDebug(…); } }` has no `return`. Lines 20360–20368: the same for `saveTunableParamLeagueOverrides`. In JavaScript a function without `return` returns `undefined`, so at line 21189 `!saveTunableParamRegistryOverrides()` evaluates to `true` after a successful write, the `if` is taken and line 21190 throws. At line 21136 the same expression sets `_rbOk = false`, and lines 21256–21261 return the "rollback incomplete" result.
    * Damage to the engine: None today, because the freeze gate blocks every apply. Once the freeze is lifted, no tuner or grid proposal can be applied, and each attempt reports a false inconsistent-rollback error.
    * Permanent fix: (a) index.html, `saveTunableParamRegistryOverrides` lines 20305–20310 and `saveTunableParamLeagueOverrides` lines 20362–20367. (b) BEFORE (lines 20305–20310):
```
localStorage.setItem(TUNABLE_PARAM_REGISTRY_STORAGE_KEY, JSON.stringify(out));
} catch (e) {
engineDebug("saveTunableParamRegistryOverrides failed to persist: " + (e?.message || String(e)), {
error: e
});
}
```
AFTER:
```
localStorage.setItem(TUNABLE_PARAM_REGISTRY_STORAGE_KEY, JSON.stringify(out));
return true;
} catch (e) {
engineDebug("saveTunableParamRegistryOverrides failed to persist: " + (e?.message || String(e)), {
error: e
});
return false;
}
```
BEFORE (lines 20362–20367):
```
localStorage.setItem(TUNABLE_PARAM_LEAGUE_OVERRIDES_KEY, JSON.stringify(g_tunableParamLeagueOverrides));
} catch (e) {
engineDebug("saveTunableParamLeagueOverrides failed to persist: " + (e?.message || String(e)), {
error: e
});
}
```
AFTER:
```
localStorage.setItem(TUNABLE_PARAM_LEAGUE_OVERRIDES_KEY, JSON.stringify(g_tunableParamLeagueOverrides));
return true;
} catch (e) {
engineDebug("saveTunableParamLeagueOverrides failed to persist: " + (e?.message || String(e)), {
error: e
});
return false;
}
```
(c) Application steps: 1. Edit lines 20362–20367 first, then lines 20305–20310. (d) Related items: `setTunableParam`, `pruneUnverifiedLeagueOverrideDrift` and every other caller ignore the return value and are unaffected. Issue 18 changes the same function's body (lines 20300–20303); the two fixes do not overlap. (e) Test procedure (network blocked): 1. In Node, load lines 19675–21313 with a stub localStorage, a freeze gate stub whose `allowsMutation()` returns true, and stubs for `engineDebug`, `getTotalSettledCountForLeague` (returning the proposal's sample count) and `setConfigEvaluationState`. 2. Store a valid proposal `{ proposalId: "P1", league: "nba", marketKey: "ft", sampleCount: 30, promotions: [ { key: "teamWeightBase", val: 0.6 } ] }` and call `applyTunerProposal("nba")`. Expected before the fix: `{ ok: false, rollbackFailed: true }`. Expected after the fix: `{ ok: true }` and `getTunableParam("teamWeightBase", "nba", "ft") === 0.6`. 3. Make the stub `setItem` throw; expected after the fix: `{ ok: false }` without `rollbackFailed`. (f) Adjacent behaviour: with the real freeze gate the call still returns "Overhaul freeze active"; run `node tests/run-godfather-e2e-tests.js`; expected: all pass.
    * Improvement after the fix: Before: every unfrozen apply throws "Failed to persist tunable parameter state" and reports an inconsistent rollback. After: a successful write applies the proposal, and only a real storage failure rolls back, with a truthful rollback status.

Issue 20:
Name: Volatility limit is NaN for 238 of 256 leagues until the learned cache holds 25 samples, so FT, team-total and 1H picks are forced to NO PLAY in replays, after tip-off and on the first fixture of a league
1. [Medium] [CONFIRMED BUG] Volatility limit is NaN for 238 of 256 leagues until the learned cache holds 25 samples, so FT, team-total and 1H picks are forced to NO PLAY in replays, after tip-off and on the first fixture of a league

    * Location: >> index.html, `getLeagueVolLimit` line(s) 31723–31733 (fallback at 31730–31732), `getLeagueScoreBase` line(s) 31912–31918 (line 31917), `LEAGUE_BASES` line(s) 30948–31204 (no `unknown` key), `LEAGUE_VOL_LIMITS` line(s) 31537–31557, `getLearnedLeagueStats` line(s) 31882–31911 (`VOL_CACHE_MIN_SAMPLES` = 25, line 31707), `bbHistoricalCutoffActive` line(s) 31714–31722; consumers `getMarketVolLimit` line(s) 74124–74142, FT volatility ratio line(s) 73393 and 73517–73524, 1H volatility ratio line(s) 73776 and 73897–73904, FT/team block line(s) 77122, 77213, 77247, 77254, 1H block line(s) 77201, 77223, 77262, 77267
    * Why it’s an issue: Classification CONFIRMED BUG. (1) What the code does now: `getLeagueVolLimit` returns the fixed limit only for the 18 leagues in `LEAGUE_VOL_LIMITS`. Otherwise it uses the learned volatility cache, which is skipped when the prediction cutoff is in the past (`bbHistoricalCutoffActive`) or in replay mode, and which needs at least 25 distinct team-game scores for the league. When neither is available, it falls back to `LEAGUE_VOL_LIMITS.default * (eb / LEAGUE_BASES.unknown)` (line 31731). `LEAGUE_BASES` has no `unknown` key (256 league keys, none named `unknown`, and no assignment anywhere in the file), so the divisor is `undefined`, the product is NaN, and `clampNumber(NaN, 6, 30)` returns NaN (line 15539). (2) How it executes: `getMarketVolLimit(league, "ft")` and `(league, "h1")` return NaN (line 74127 passes the NaN through). In the FT projection, `_ftVolInputsValid` requires a finite `volLimit` (line 73521), so `ftVolRatio` is NaN. `runAnalysis` then sets `ftCalc.volatilityBlock = true` (line 77122), and the FT, Team A and Team B picks become "NO PLAY" (lines 77213, 77247, 77254). The 1H volatility ratio is NaN for the same reason (line 73901), so the 1H, 1H Team A and 1H Team B picks are also "NO PLAY" (lines 77223, 77262, 77267). The status text reads "FT/team volatility unavailable despite a valid sample" (line 76915). (3) When this happens: (a) every replay or backtest run, and every run whose cutoff (the fixture start time) is already in the past, for the 238 leagues without a fixed limit; (b) the first fixture analysed in such a league, because one SofaScore fetch adds at most 10 games per team (`scoredList` is the Last-10 window, lines 16331 and 16521), which is 20 samples, below the 25 required; (c) any league evicted from the 50-league cache (`VOL_CACHE_MAX_LEAGUES`, line 31711). (4) What it should do: the documented fallback scales the default limit by the league's base total, and line 71434 shows that the engine's own unknown-league base is 160. The fallback must use a defined reference base and never divide by `undefined`. (5) Affected: FT, team-total and 1H picks in 238 leagues, under the conditions above; it also removes the league scaling of the signal-model default SD, which then falls back to the unscaled NBA SD (lines 2100–2102), and it sets the H2H blend weight to 0, because `getH2HWeight` returns 0 when the market volatility limit is not finite (line 50050). (6) Dependencies: `LEAGUE_BASES`, `LEAGUE_VOL_LIMITS`, the `engineVolCache_v1` localStorage cache, `bbResolvePredictionCutoffMs`.
    * Proof: Executed. Script `evidence/vol-unknown.js` loads the shipped `bbStrictFinite` (1821), `clampNumber` (15533), `BB_TEAM_SCORING_CORRELATION`/`BB_TOTAL_SD_FACTOR` (2031–2032), `LEAGUE_BASES` (30948–31204), `LEAGUE_VOL_LIMITS` (31537–31557), the `VOL_CACHE_*` constants (31706–31713), `getLeagueVolLimit` (31723), `getLeagueScoreBase` (31912) and `getMarketVolLimit` (74124) into a Node `vm`, with the learned cache stubbed as empty (the cold-cache or historical-cutoff state). Output (`evidence/vol-unknown.out`): `LEAGUE_BASES has unknown key: false  LEAGUE_BASES.unknown = undefined`; `nba getLeagueVolLimit= 19.79…`; `lkl getLeagueVolLimit= NaN getMarketVolLimit(ft)= NaN`; the same NaN for `plk`, `cba`, `korea_kbl` and `vietnam_vba`; `leagues whose FT vol limit is NaN (no learned cache): 238`. Expected: a finite limit for every league.
    * Damage to the engine: In 238 of the 256 leagues, a replay or backtest, an analysis after tip-off, or the first analysis of a fixture in a league the engine has not cached yet produces no FT, Team A, Team B, 1H, 1H Team A or 1H Team B pick, even with a full Last-10 sample. Replay and backtest results for these leagues therefore cannot evaluate the engine's FT, team and 1H decisions. In live use the block clears only once the learned cache has 25 samples, so whether a pick is shown depends on how many other fixtures of that league were analysed before.
    * Permanent fix: (a) index.html, `getLeagueVolLimit` lines 31730–31732 and `getLeagueScoreBase` line 31917. (b) BEFORE (lines 31730–31732):
```
const eb = LEAGUE_BASES[lk] || LEAGUE_BASES.unknown;
const scaled = LEAGUE_VOL_LIMITS.default * (eb / LEAGUE_BASES.unknown);
return clampNumber(scaled, VOL_CACHE_MIN_LIMIT, VOL_CACHE_MAX_LIMIT);
```
BEFORE (line 31917):
```
return LEAGUE_BASES.unknown;
```
(c) AFTER (lines 31730–31732):
```
const _refBase = bbStrictFinite(LEAGUE_BASES.unknown) && Number(LEAGUE_BASES.unknown) > 0 ? Number(LEAGUE_BASES.unknown) : BB_UNKNOWN_LEAGUE_BASE;
const eb = bbStrictFinite(LEAGUE_BASES[lk]) && Number(LEAGUE_BASES[lk]) > 0 ? Number(LEAGUE_BASES[lk]) : _refBase;
const scaled = LEAGUE_VOL_LIMITS.default * (eb / _refBase);
return clampNumber(scaled, VOL_CACHE_MIN_LIMIT, VOL_CACHE_MAX_LIMIT);
```
AFTER (line 31917):
```
return BB_UNKNOWN_LEAGUE_BASE;
```
and insert directly above `function getLeagueVolLimit` (before line 31723):
```
const BB_UNKNOWN_LEAGUE_BASE = 160;
```
(d) Application steps: 1. Insert the constant. 2. Replace lines 31730–31732 and line 31917 as shown. 3. Do not add an `unknown` key to `LEAGUE_BASES`: the regulation-minutes test at line 51882 already excludes such a sentinel, but other code may iterate the table's keys as leagues. The value 160 is the unknown-league base the engine already uses at line 71434 (`LEAGUE_BASES[league] || LEAGUE_BASES.unknown || 160`); the owner should confirm it. (e) Related items: `getLineSanityBands` at line 55403 and line 71434 read the same missing sentinel, but every selectable league has a `LEAGUE_BASES` entry (all 256 keys of `LEAGUE_REGISTRY_PACK`, line 117283), so they only matter for an unlisted key. (f) Test procedure (network blocked): 1. Re-run `evidence/vol-unknown.js` against the edited file; expected: `leagues whose FT vol limit is NaN (no learned cache): 0`, and for `lkl` a finite limit of 21.398918… (12 × √2.72 × 173/160). 2. Run `node tests/run-inline-script-syntax.js` and `node tests/run-l20-core-tests.js`; expected: all pass. 3. Confirm that the in-app math tests asserting NBA volatility (lines 50226–50233, 50881–50886, 51840) are unchanged, since `nba` keeps its fixed limit. (g) Adjacent behaviour: the 18 leagues with a fixed limit and every league with a learned cache of 25 or more samples give the same values as before.
    * Improvement after the fix: Before: for `lkl` (and 237 other leagues) with a cold cache or a past cutoff, the FT volatility limit is NaN and the FT, team and 1H picks are all "NO PLAY". After: the limit is a finite league-scaled default (21.40 for `lkl`), the volatility ratios are computed, and those markets are decided by their normal edge, sample and H2H gates.

Issue 21:
Name: Women's NCAA format entries cite a source key that does not exist, so the league-format registry audit marks ncaaw invalid and the golden math tests fail
1. [Low] [CONFIRMED BUG] Women's NCAA format entries cite a source key that does not exist, so the league-format registry audit marks ncaaw invalid and the golden math tests fail

    * Location: >> index.html, `BB_LEAGUE_FORMAT_SOURCES` line(s) 32195–32202; `BB_LEAGUE_FORMAT_REGISTRY` entries `usa_ncaa_division_i_national_championship_women` line(s) 33434–33438 and `ncaaw` line(s) 33444–33448 (`source: "ncaa_women"` at 33437 and 33447); `bbAuditLeagueFormatRegistry` line(s) 33497–33527 (check at 33515); golden math test assertion line(s) 51660–51663 inside `window.__BB_RUN_MATH_TESTS__` (line 50217)
    * Why it’s an issue: Classification CONFIRMED BUG. (1) What the code does now: two registry entries name the provenance key `"ncaa_women"`, but `BB_LEAGUE_FORMAT_SOURCES` defines only `fiba`, `ncaa_men`, `nba`, `nba_gl`, `wnba` and `ausnbl`. `bbAuditLeagueFormatRegistry` treats a confirmed entry whose `source` has no entry in `BB_LEAGUE_FORMAT_SOURCES` as invalid (line 33515: `confirmed && !BB_LEAGUE_FORMAT_SOURCES[entry.source]`). (2) How it executes: the audit walks the 256 options of `#leagueSelect` and returns `invalid: ["usa_ncaa_division_i_national_championship_women", "ncaaw"]`. The golden math test block at lines 51660–51663 asserts `_reg.invalid.length === 0`, so `__BB_RUN_MATH_TESTS__` reports a failure (the report says "N golden math test(s) failed", line 52143). (3) What it should do: every confirmed registry entry must cite a defined source, so the audit returns no invalid entries and the golden tests pass. (4) Why it matters: the golden math suite is the owner's in-app proof that the engine's rules hold. A permanent false failure hides real failures in the same report, and two leagues carry a provenance reference that resolves to nothing. (5) Affected: the women's NCAA registry entries, the registry audit and the golden math test report. Live period resolution is not affected: `getLeagueRegulationPeriods` (line 42688) uses `bbResolveVerifiedRegulationPeriods`, which does not read `source`. (6) Dependencies: `#leagueSelect` options, `getLeagueFetchRulesForLeague`.
    * Proof: Executed. Script `evidence/fmt-registry.js` loads the shipped `BB_RETIRED_NO_HISTORY_LEAGUES` and `bbIsRetiredNoHistoryLeague` (14385–14390), `BB_DEDUPED_LEAGUE_ALIASES` and `normalizeLeagueKey` (31981–32006), `LEAGUE_FETCH_RULES`, `BB_LEAGUE_FORMAT_SOURCES` and `BB_LEAGUE_FORMAT_REGISTRY` (32007–33483) and the registry helpers (33484–33535) into a Node `vm`. It gives `#leagueSelect` the 256 real option values parsed from the same file. Output (`evidence/fmt-registry.out`): `audit: {"total":256,"missing":[],"invalid":["usa_ncaa_division_i_national_championship_women","ncaaw"],"conflicts":[]}`; `BB_LEAGUE_FORMAT_SOURCES keys: fiba,ncaa_men,nba,nba_gl,wnba,ausnbl`; `line-51662 condition _reg.invalid.length === 0: false`. Expected: `invalid: []`. The browser run of the shipped suite (`evidence/browser/run-math.js`, headless Chromium with all network requests aborted) confirms the effect: its failure list (`evidence/browser/math-suite.out`) includes "#310 every selectable league has a verified registry entry, aliases resolve first, and the unresolved league stays NO PLAY for period markets", the check at line 51663.
    * Damage to the engine: No prediction changes. The golden math test suite can never pass in full, and the format registry carries an undefined provenance for the two women's NCAA competitions.
    * Permanent fix: (a) index.html, `BB_LEAGUE_FORMAT_SOURCES`, lines 32197–32198. (b) BEFORE:
```
ncaa_men: "https://www.ncaa.org/championships/playing-rules/mens-basketball-playing-rules/",
nba: "https://www.nba.com/news/faq",
```
(c) AFTER:
```
ncaa_men: "https://www.ncaa.org/championships/playing-rules/mens-basketball-playing-rules/",
ncaa_women: "https://www.ncaa.org/championships/playing-rules/womens-basketball-playing-rules/",
nba: "https://www.nba.com/news/faq",
```
(d) Application steps: 1. Insert the `ncaa_women` line as shown. 2. Before committing, the owner confirms that the URL is the NCAA women's playing-rules page (it follows the pattern of the existing `ncaa_men` source; it was not fetched during this read-only audit). (e) Related items: none; no other registry entry cites an undefined source (the script's grouping shows only `fiba`, `ausnbl`, `ncaa_men`, `ncaa_women`, `nba`, `nba_gl` and `wnba` in use). (f) Test procedure (network blocked): 1. Re-run `evidence/fmt-registry.js` against the edited file; expected `invalid: []` and `line-51662 condition … true`. 2. Run `node tests/run-inline-script-syntax.js`; expected: all inline scripts parse. (g) Adjacent behaviour: `getLeagueRegulationPeriods("ncaaw")` stays 4 and `getLeagueRegulationPeriods("ncaa")` stays 2; no market eligibility changes.
    * Improvement after the fix: Before: the registry audit lists `ncaaw` and `usa_ncaa_division_i_national_championship_women` as invalid and the golden math suite reports a failure. After: the audit returns no invalid entries and that assertion passes.

Issue 22:
Name: NCAA team map sends "Nevada" to ESPN team id 4 instead of Nevada's id 2440, and the fetch path does not check the returned team's identity
1. [Low] [CONFIRMED BUG] NCAA team map sends "Nevada" to ESPN team id 4 instead of Nevada's id 2440, and the fetch path does not check the returned team's identity

    * Location: >> index.html, `NCAA_TEAM_MAP` line(s) 33607–33684 (entry `nevada: 4` at line 33652); `lookupTeamId` line(s) 58638–58662 (NCAA branch at 58658–58661); `validateTeamId` line(s) 58801–58808; ESPN fetch entry line(s) 71197–71202; `fetchScheduleCore` line(s) 59796 onward
    * Why it’s an issue: Classification CONFIRMED BUG. (1) What the code does now: `NCAA_TEAM_MAP` maps the normalised name `nevada` to ESPN id `4`, but ESPN's men's college basketball id for the Nevada Wolf Pack is 2440 (ESPN team pages `mens-college-basketball/team/_/id/2440/nevada-wolf-pack`, roster and schedule pages for 2025-26). (2) How it executes: on the NCAA league, when the user types "Nevada" and presses Fetch without picking a team from the dropdown, `selectedTeamIds.A` is null, so `lookupTeamId("Nevada", "ncaa")` returns `4` (line 58659, exact key match). `validateTeamId(4, "ncaa")` accepts any id of 2 or more (line 58806), so `searchTeamFromAPI` is never called. The engine then requests `…/mens-college-basketball/teams/4…` and the schedule for id 4 (lines 71197–71246). No step compares the fetched team's name with "Nevada": `fetchScheduleCore` contains no name or identity check. (3) What it should do: the map must hold Nevada's real id, so a typed "Nevada" fetches Nevada. (4) Why it matters: the result depends on what ESPN serves for id 4. If no team has that id, the fetch fails with no history. If another program has it, that program's games are used as Nevada's Last-10 and H2H, which silently corrupts every projection for the fixture. (5) Affected: NCAA fixtures involving Nevada entered by typing the name. Picking Nevada from the team dropdown sets `selectedTeamIds` from the ESPN catalogue and is not affected. (6) Dependencies: ESPN site API team ids.
    * Proof: Static code proof with an external reference. Line 33652 reads `nevada: 4,`. Lines 58658–58660 read `if (normalizeLeagueKey(leagueHint) === "ncaa") { if (Object.prototype.hasOwnProperty.call(NCAA_TEAM_MAP, n)) return NCAA_TEAM_MAP[n]; …`, and line 58806 reads `… === "ncaa") return n >= 2;`, so id 4 passes. ESPN's own team pages identify the Nevada Wolf Pack as id 2440 (checked by web search during the audit; no request was sent to the engine's Worker or to the ESPN API). Which team, if any, ESPN serves under id 4 was not determined, so the exact damage is stated for both outcomes.
    * Damage to the engine: A typed "Nevada" on an NCAA fixture either fails to load history or loads another program's games as Nevada's, with no warning.
    * Permanent fix: (a) index.html, `NCAA_TEAM_MAP`, line 33652. (b) BEFORE:
```
nevada: 4,
```
(c) AFTER:
```
nevada: 2440,
```
(d) Application steps: 1. Replace line 33652 as shown. (e) Related items: the NBA map (lines 33536–33606) uses ESPN's 1–30 numbering; the remaining NCAA ids and the WNBA map entries for the 2025–26 expansion teams (`valkyries`, `fire`, `tempo`) were not independently verified in this audit. (f) Test procedure (network blocked): 1. Run `node tests/run-inline-script-syntax.js`; expected: all inline scripts parse. 2. In Node, evaluate `NCAA_TEAM_MAP.nevada`; expected `2440`. 3. With the Worker blocked, `lookupTeamId("Nevada", "ncaa")` returns `2440` and `validateTeamId(2440, "ncaa")` returns true. (g) Adjacent behaviour: no other key in the map changes.
    * Improvement after the fix: Before: typing "Nevada" on an NCAA fixture requests ESPN team 4. After: it requests ESPN team 2440, the Nevada Wolf Pack.

Issue 23:
Name: Trap gates T1–T4 judge FT, 1H and team-total picks on at most 5 games per team for fetched history, because the competition filter stops at 5 instead of the live Last-10 window
1. [Medium] [CONFIRMED BUG] Trap gates T1–T4 judge FT, 1H and team-total picks on at most 5 games per team for fetched history, because the competition filter stops at 5 instead of the live Last-10 window

    * Location: >> index.html, `filterSeriesForCurrentCompetition` line(s) 40308–40354 (cap at 40343: `if (same.length >= 5) break;`); `bbTrapSample` line(s) 40355–40480 (`fcc` at 40399, team markets 40407–40410, FT/1H totals 40400–40405 and 40467–40468); trap gate consumer line(s) 40832–40860 (T1 40840–40841, T2 40843, T3 40845–40853, T4 40857–40859); window constant `BB_LIVE_FORM_WINDOW` line(s) 19653; lock note CLIENT-#193 line(s) 19652 (read only)
    * Why it’s an issue: Classification CONFIRMED BUG, a conformance defect against design decision D03 ("live Last-10 everywhere": one constant drives projections and trap gates) and new evidence against the behaviour recorded in CLIENT-#193 ("one constant for projections, trap gates (bbTrapSample/bbSampleStats)…"). The defective line itself carries no lock. (1) What the code does now: `bbTrapSample` builds the historical sample for the trap gates. For `team_a`, `team_b`, `h1_team_a`, `h1_team_b`, `ft` and `h1` it passes every fetched series through `filterSeriesForCurrentCompetition` (`fcc`, line 40399). For provider-tagged (non-manual) series, that filter keeps current-competition games but stops at five (line 40343), while its manual branch keeps `BB_LIVE_FORM_WINDOW` values (line 40313). `bbTrapSample`'s own `single`/`pair` helpers then slice to `BB_LIVE_FORM_WINDOW` (10), but only five values reach them. (2) How it executes: `runAnalysis` → trap/integrity gate (line 40832: `const _smp = bbTrapSample(mk, parsed); const S = bbSampleStats(_smp);`). T1 ("team never scored above/below L"), T2 (hit-rate block below 45%, warn below 55%), T3 (bait detection) and T4 (projection vs history median in SD units) are all computed from `S`, which holds at most five games per team for fetched history. (3) What it should do: under D03 the trap gates use the same live Last-10 window as the projection, so the filter must keep up to `BB_LIVE_FORM_WINDOW` current-competition games. The quarter trap path has the same defect through a different constant (Issue 10); this issue covers the FT, 1H and team-total markets. (4) Why it matters: the projection averages ten games, but the gates that can BLOCK a pick look at only the newest five, so a hot or cold five-game streak can block, or fail to warn about, a pick the ten-game evidence does not support. (5) Affected: trap gates for FT, 1H, Team A, Team B, 1H Team A and 1H Team B for every auto-fetched history whose series carries competition tags (untagged fetched series are already rejected by the same filter, line 40318). Manual histories are not affected. (6) Dependencies: `getManualSeries`, `getManualAllowedSeries`, `getCurrentCompetitionIdentity`, `bbSampleStats` (CLIENT-#4, read only).
    * Proof: Executed. Script `evidence/trap-window.js` loads the shipped `bbSampleStats` (40278), `filterSeriesForCurrentCompetition` (40308), `bbTrapSample` (40355), `bbCoerceSeasonType` (49467), `bbStrictFinite` (1821) and the value of `BB_LIVE_FORM_WINDOW` (19653) into a Node `vm`. It supplies a fetched history of 10 current-competition games per team (tagged with the fixture's competition id, `__bbManualSource` false). Output (`evidence/trap-window.out`): `filterSeriesForCurrentCompetition(10 tagged games).length = 5`; `bbTrapSample("team_a") = [101,99,104,97,110]  n = 5`; `bbTrapSample("ft") per-team A/B lengths = 5/5`. For a Team A OVER at 95.5, the shipped gate sees `5|1.00` (hit rate 100%, no T2 signal), while the ten-game window gives `10|0.50` (hit rate 50%, T2 WARN). Expected: 10 values per team, as the projection uses.
    * Damage to the engine: The T1–T4 trap gates that can force NO PLAY or add warnings on FT, 1H and team-total picks are judged on half of the history the projection uses. They block or pass picks on a five-game streak, in contradiction to the owner's Last-10 order.
    * Permanent fix: (a) index.html, `filterSeriesForCurrentCompetition`, line 40343. (b) BEFORE:
```
if (same.length >= 5) break;
```
(c) AFTER:
```
if (same.length >= BB_LIVE_FORM_WINDOW) break;
```
(d) Application steps: 1. Replace line 40343 as shown. (e) Related items: Issue 10 (quarter trap sample capped at 5 through `BB_QX.teamWindow`); the `recentForm` window of 5 in `BB_PROTECTED_EDGE_POLICY` (line 30666) only feeds the informational recent-form note (line 40897, "diagnostic only, no veto") and is not changed here. (f) Test procedure (network blocked): 1. Re-run `evidence/trap-window.js` against the edited file; expected: `filterSeriesForCurrentCompetition(10 tagged games).length = 10`, `bbTrapSample("team_a")` n = 10, FT per-team lengths `10/10`. 2. Run `node tests/run-l20-core-tests.js` and `node tests/run-strict-l20-tests.js`; expected: all pass. (g) Adjacent behaviour: manual histories (already 10) and the projection are unchanged; the H2H path does not use this filter.
    * Improvement after the fix: Before: for a team with 10 fetched games, the trap gates see 5 (`[101,99,104,97,110]`) and report a 100% Over hit rate at 95.5. After: they see all 10 games, report the true 50% hit rate, and raise the T2 warning the ten-game evidence calls for.

Issue 24:
Name: Exported P3 data-integrity self-test still expects the retired five-game history limit and reports 6 failures against the shipped Last-10 selector
1. [Low] [CONFIRMED BUG] Exported P3 data-integrity self-test still expects the retired five-game history limit and reports 6 failures against the shipped Last-10 selector

    * Location: >> index.html, `bbPriority3DataIntegritySelfTest` line(s) 41682–41800 (failing checks at 41732, 41733, 41742, 41748–41751, 41752–41755, 41760–41763), exported at line 41801; selector `bbP3SelectValidatedHistory` line(s) 41447–41626 (`const requestedLimit = 10;` at 41449, `.slice(0, requestedLimit)` at 41591)
    * Why it’s an issue: Classification CONFIRMED BUG (test tooling). (1) What the code does now: `bbP3SelectValidatedHistory` returns up to 10 validated games (line 41449, `requestedLimit = 10`, as D03 requires). The exported developer self-test `window.bbPriority3DataIntegritySelfTest` feeds it 8 valid games (lines 41700–41705) and still asserts the retired behaviour: "validated history always returns only the newest five eligible games" (41732), `requestedLimit === 5` and `selectedCount === 5` (41733), and `.length === 5` after excluding one record (41751, 41755, 41763). Check 41742 also expects a blank `expectedCompetitionId` to fail closed, but the selector deliberately falls back to `bbP3ResolveCompetitionId(root)` (line 41486), and the test root supplies `competitionId: "comp-1"` (line 41717). (2) How it executes: calling `bbPriority3DataIntegritySelfTest()` from the console returns `ok: false` with six failed checks. (3) What it should do: assert the shipped Last-10 limit and the documented fallback, so the test passes on correct code and fails only on a real regression. (4) Why it matters: a self-test that always fails cannot detect a real regression in the history selector, which decides which games feed every projection. (5) Affected: the P3 self-test only; no prediction path calls it. (6) Dependencies: `bbP3SelectValidatedHistory`, `bbP3ResolveCompetitionId`, `bbBuildMultiHorizonProfile`, `bbP3RowsForSeries`, `bbP3EstimateEffectiveSampleSize`.
    * Proof: Executed. Script `evidence/p3-selftest.js` loads the shipped self-test and every function it calls (`bbStrictFinite`, `bbArithmeticMean`, `bbP3ComputeDisjointHorizonShadow`, `bbP3ResolveCompetitionId`, `bbP3ResolveTeamId`, `bbP3SameEventTime`, `bbP3SelectValidatedHistory`, `bbP3SampleVariance`, `bbP3Tcritical95`, `bbP3DescribeTrend`, `bbP3RowsForSeries`, `bbBuildMultiHorizonProfile`, `bbP3EstimateEffectiveSampleSize`) into a Node `vm`. Only ISO date parsing, the cutoff (from the test's own `predictionDate`) and fixture lookups are stubbed. Output (`evidence/p3-selftest.out`): `passed: 15  failed: 6`; failed checks: "validated history always returns only the newest five eligible games", "history selector records a five-game maximum", "missing exact competition identity fails closed", "unsettled records are excluded", "missing event identity is excluded", "date and tag timestamp mismatch is excluded". With the corrections below applied to a scratch copy (`evidence/fixcheck/index-p3.html`), the same script prints `passed: 21  failed: 0` (`evidence/p3-selftest-fixed.out`). The same result appears in the real page: the offline headless-Chromium run of every exported self-test (`evidence/browser/t3.js`, output `evidence/browser/selftests-shipped.out`) reports `bbPriority3DataIntegritySelfTest` with `"passed": 15` and six failed checks.
    * Damage to the engine: No prediction changes. The developer self-test for the history selector permanently reports failure, so it cannot signal a real selector regression.
    * Permanent fix: (a) index.html, `bbPriority3DataIntegritySelfTest`, lines 41732, 41733, 41742, 41751, 41755 and 41763. (b) BEFORE (41732):
```
check("validated history always returns only the newest five eligible games", () => selected.length === 5 && selected[0] === 100 && selected[4] === 104 && selected.__bbP3Eligible === true);
```
(c) AFTER (41732):
```
check("validated history returns the newest eligible games up to the Last-10 limit", () => selected.length === 8 && selected[0] === 100 && selected[7] === 107 && selected.__bbP3Eligible === true);
```
BEFORE (41733):
```
check("history selector records a five-game maximum", () => selected.__bbP3Meta.requestedLimit === 5 && selected.__bbP3Meta.selectedCount === 5 && selected.__bbP3Meta.uniqueValidatedCount === 8 && selected.__bbP3Meta.horizonShadowStatus === "DISABLED_LAST5_ONLY" && selected.__bbP3Meta.horizonCandidateCount === 0);
```
AFTER (41733):
```
check("history selector records the ten-game maximum", () => selected.__bbP3Meta.requestedLimit === 10 && selected.__bbP3Meta.selectedCount === 8 && selected.__bbP3Meta.uniqueValidatedCount === 8 && selected.__bbP3Meta.horizonShadowStatus === "DISABLED_LAST5_ONLY" && selected.__bbP3Meta.horizonCandidateCount === 0);
```
BEFORE (41742):
```
check("missing exact competition identity fails closed", () => bbP3SelectValidatedHistory(values, dates, tags, root, 5, "ft", "team-1", "").length === 0);
```
AFTER (41742):
```
check("blank expected competition falls back to the root competition identity", () => bbP3SelectValidatedHistory(values, dates, tags, root, 5, "ft", "team-1", "").length === 8);
```
Lines 41751, 41755 and 41763: BEFORE `} : t), root, 5, "ft", "team-1", "comp-1").length === 5);` AFTER `} : t), root, 5, "ft", "team-1", "comp-1").length === 7);`
(d) Application steps: 1. Replace the six lines as shown. 2. Change nothing in `bbP3SelectValidatedHistory`. (e) Related items: Issue 16 (another exported self-test still asserting the retired Last-5 window); `bbP3ComputeDisjointHorizonShadow` keeps its fixed status `"DISABLED_LAST5_ONLY"`, which check 41733 still asserts. (f) Test procedure (network blocked): 1. Run `node evidence/p3-selftest.js index.html` on the edited file; expected `passed: 21  failed: 0`. 2. Run `node tests/run-inline-script-syntax.js`; expected: all inline scripts parse. (g) Adjacent behaviour: no engine code changes; only the self-test's expectations change.
    * Improvement after the fix: Before: `bbPriority3DataIntegritySelfTest()` returns 15 passed and 6 failed on correct code. After: it returns 21 passed and 0 failed, and any future change to the selector's limit or exclusions makes it fail.

Issue 25:
Name: Tracker repair sweep permanently deletes picks whose game finished while the app was closed, because it runs on load before the settlement pass
1. [High] [CONFIRMED BUG] Tracker repair sweep permanently deletes picks whose game finished while the app was closed, because it runs on load before the settlement pass

    * Location: >> index.html, `bbTrackerRepairSweep` line(s) 44909–44971 (stale-pending rule at 44924–44929, tombstones and cloud delete queue at 44943–44957); call sites in `hydrateTrackedPicks` line(s) 44445 (after the server merge) and 44500 (`finally`); `refreshTrackerInBackground` line(s) 43872–43910 (hydrate at 43888, settlement `refreshTrackedPickResults()` at 43892); settlement candidate filter line(s) 47924; boot call line(s) 79913–79915; `openTrackerModal` line(s) 45154–45169; constant `TRACKER_SETTLED_VISIBLE_MS` (10 h) line(s) 33867
    * Why it’s an issue: Classification CONFIRMED BUG. (1) What the code does now: `bbTrackerRepairSweep` treats every active pick that is still `pending` 10 hours after its tip-off as a "stale never-settled" pick. It removes the pick, writes its keys into `deletedSignatures` and `g_deletedSigLock`, and queues it for deletion from the cloud tracker (`bbTk3QueueDelete`). (2) How it executes: only the client settles picks (`refreshTrackedPickResults`; the Worker's tracker routes merge state and do not settle). On every app start (line 79914) and every tracker open (line 45164), `refreshTrackerInBackground` first awaits `hydrateTrackedPicks` (line 43888), which runs the sweep on the merged state (line 44445) and again in its `finally` (line 44500). Only afterwards does it call `refreshTrackedPickResults()` (line 43892), whose candidates are the pending picks still in the buckets (line 47924). A pick saved before an evening game, when the app stays closed until the next morning (10 h or more after tip-off), is therefore deleted and tombstoned before the settlement pass can fetch its final score. (3) What it should do: a pending pick may only be treated as never-settled after a settlement pass has had the chance to settle it. (4) Why it matters: the tracked record, the win/loss statistics, the lifetime ledger and every learning input built from settled picks lose real wins and losses, permanently and on every device: the tombstone blocks the pick from being merged back from the cloud, and the cloud copy is deleted. (5) Affected: every tracked pick, auto or manual, whose game ends while the app is closed for at least 10 hours after tip-off; with D11, auto picks count in the main record. (6) Dependencies: `hydrateTrackedPicks`, `refreshTrackedPickResults`, `bbTk3QueueDelete`, `lockDeletedPickKeys`, `isPickDeleted`.
    * Proof: Executed. Script `evidence/sweep-order.js` extracts the shipped `bbTrackerRepairSweep` and its helpers with the same extraction rules as `tests/run-tracker-repair-tests.js`. It builds the state a device has on opening the app the morning after: two pending picks whose games tipped off 11 h and 13 h ago (never settled, because the app was closed) and one pick for tonight. It then runs the sweep as `hydrateTrackedPicks` does (line 44445) and applies the settlement candidate filter of line 47924. Output (`evidence/sweep-order.out`): `hydrate sweep result: {"changed":true,"stalePendingDeleted":2,"womensDeleted":0}`; `after sweep: active = p3 | tombstones = 4 | queued for cloud delete = p1, p2`; `settlement candidates afterwards: E103`; `p1 still deleted if it reappears from cloud: true`. Expected: last night's picks E101 and E102 remain candidates for the settlement pass that runs next. The ordering itself is static code proof: line 43888 (`await _bbLimit(hydrateTrackedPicks(forceHydrate), 25e3);`) precedes line 43892 (`await _bbLimit(refreshTrackedPickResults(), 9e4);`).
    * Damage to the engine: Real picks, each with a final result available, are erased from the tracker, from its statistics and from the cloud copy instead of being settled. The engine's own performance record silently loses part of every slate that finished while the app was closed. The repair exists to clean picks that can never settle, but its only test of "never settled" is elapsed time, measured before any settlement attempt.
    * Permanent fix: (a) index.html, `bbTrackerRepairSweep`: lines 44917–44918, 44926–44930 and 44942. A stale pending pick is first flagged, and deleted only if it is still pending one further visibility window later, so at least one app open with a settlement pass happens in between. (b) BEFORE (44917–44918):
```
const keepActive = [];
active.forEach(pick => {
```
AFTER (44917–44918):
```
const keepActive = [];
let staleFlagged = 0;
active.forEach(pick => {
```
BEFORE (44926–44930):
```
if (status === "pending" && gameTs > 0 && now - gameTs >= TRACKER_SETTLED_VISIBLE_MS) {
stalePending.push(pick);
return;
}
keepActive.push(pick);
```
(c) AFTER (44926–44930):
```
if (status === "pending" && gameTs > 0 && now - gameTs >= TRACKER_SETTLED_VISIBLE_MS) {
const staleSeenAt = Number(pick.stalePendingSeenAt) || 0;
if (staleSeenAt > 0 && now - staleSeenAt >= TRACKER_SETTLED_VISIBLE_MS) {
stalePending.push(pick);
return;
}
if (!staleSeenAt) {
pick.stalePendingSeenAt = now;
staleFlagged++;
}
}
keepActive.push(pick);
```
BEFORE (44942):
```
if (!purged.length) return { changed: false, stalePendingDeleted: 0, womensDeleted: 0 };
```
AFTER (44942):
```
if (!purged.length) {
if (staleFlagged) state.updatedAt = (new Date).toISOString();
return { changed: staleFlagged > 0, stalePendingDeleted: 0, womensDeleted: 0, stalePendingFlagged: staleFlagged };
}
```
(d) Application steps: 1. Apply the three replacements. 2. Update `tests/run-tracker-repair-tests.js` case s1–s6: the first sweep now flags (`stalePendingFlagged: 1`, nothing deleted); give the stale pick a `stalePendingSeenAt` older than 10 h to assert the deletion, tombstone and tk3 queue. (e) Related items: design decision D12 (forecast-only NO PLAY rows are never purged and settle as OBSERVED) is also at risk from the same rule while such a row is pending; the women's-league purge in the same function is unchanged. (f) Test procedure (network blocked): 1. Run `node evidence/sweep-order.js <edited index.html> phase2`; expected: first sweep `stalePendingDeleted: 0, stalePendingFlagged: 2`, settlement candidates `E101, E102, E103`, no tombstones; after the settlement pass settles p1 and a later sweep, `p1:win` is kept and only the still-unsettled p2 is deleted (verified on the scratch copy `evidence/fixcheck/index-sweep.html`, output `evidence/sweep-order-fixed.out`). 2. Run the updated `node tests/run-tracker-repair-tests.js`; expected: all pass. (g) Adjacent behaviour: the women's-league purge, `archiveExpiredTrackedPicks` and the Military Raid stage order are unchanged; recent and future pending picks are untouched as before.
    * Improvement after the fix: Before: opening the app 11–13 hours after an evening slate deletes the slate's unsettled picks (2 of 3 in the example) and tombstones them everywhere. After: those picks stay pending, the settlement pass that runs next settles them, and only a pick still unsettled a full window later is removed.

Issue 26:
Name: Second-half (2H) projection uses only the newest 5 games per team instead of the live Last-10 window, and the in-app golden test for it fails
1. [Medium] [CONFIRMED BUG] Second-half (2H) projection uses only the newest 5 games per team instead of the live Last-10 window, and the in-app golden test for it fails

    * Location: >> index.html, constant `BB_H2_MODEL_SAMPLE_SIZE` line(s) 74422; `bbH2ModelRows` line(s) 74424–74426; `bbH2ProjectionValues` line(s) 74427–74435; `bbH2RawValues` line(s) 74436–74442; `bbH2PersistModelHistory` line(s) 74446 onward (model fields at 74475–74476); fetched 2H history builders `bbNCAASecondHalfSeriesForSide` line(s) 74524–74573 (cap at 74572) and `bbRecentSecondHalfSeries` line(s) 74574–74609 (cap at 74583), called with a limit of 5 at 74720–74721 and 74734–74735; 2H projection inputs line(s) 74782–74786; golden math tests line(s) 50262 and 50264 inside `window.__BB_RUN_MATH_TESTS__` (line 50217); window constant `BB_LIVE_FORM_WINDOW` line(s) 19653
    * Why it’s an issue: Classification CONFIRMED BUG, a conformance defect against design decision D03 ("Live Last-10 everywhere": one constant drives projections; the projection averages 10 games). (1) What the code does now: the fetched 2H history is built by `bbRecentSecondHalfSeries` (or `bbNCAASecondHalfSeriesForSide`), each called with a limit of 5 and each hard-capped at 5 (`Math.min(5, …)`, lines 74583 and 74572). Every 2H model series is then cut again by `bbH2ModelRows` to `BB_H2_MODEL_SAMPLE_SIZE = 5` rows. The 2H projection takes its four inputs (Team A/B scored and allowed) from `bbH2ProjectionValues` (lines 74782–74785), so it averages at most five second halves per team. The persisted model history (`h2ModelScored5`/`h2ModelAllowed5`, lines 74475–74476) is cut the same way. (2) How it executes: the FT and 1H projections use the ten-game window, but the 2H projection, its sample tier (`getSampleTier`, line 74786) and its recency blend run on five values. (3) What it should do: under D03 the 2H series must use up to `BB_LIVE_FORM_WINDOW` (10) games, like the other periods. The app's own golden math test asserts exactly this ("2H model, raw, and visible series all use the same newest-ten observations", line 50262), and it fails. The next assertion (line 50264) still expects the retired five-game cap, so the suite contradicts itself. (4) Why it matters: the 2H total projection is built from half the history the owner ordered, so it reacts to five-game streaks and is inconsistent with the FT and 1H projections of the same fixture. (5) Affected: every 2H projection and 2H pick, plus the stored 2H model history. (6) Dependencies: `weightedRecentAverage`/`bbL10RecencyBlendMean` (the 2H average), `getSampleTier`.
    * Proof: Executed. (a) `evidence/browser/run-math.js` loads the pinned index.html in headless Chromium with every non-`file://` request aborted (5 requests blocked; no Worker or provider contacted) and runs the shipped `window.__BB_RUN_MATH_TESTS__()`. Output (`evidence/browser/math-suite.out`): `"failCount": 9`, including `"2H model, raw, and visible series all use the same newest-ten observations"`. (b) `evidence/browser/t1.js`, evaluated in the same offline page by `run-eval.js`, feeds eight 2H rows (40…47) to the shipped functions. Output (`evidence/browser/h2-window.out`): `"model": [40.25, 41.25, 42.25, 43.25, 44.25]`, `"raw": [40, 41, 42, 43, 44]`, mean 42.25, while the input box shows all eight values. Expected: all eight values, with model mean 43.75.
    * Damage to the engine: Every 2H projection averages at most five second halves per team instead of ten, so 2H picks are made on half the evidence, contrary to the owner's Last-10 order. The golden math suite can never pass.
    * Permanent fix: (a) index.html, line 74422 (constant), lines 74572 and 74583 (builder caps), lines 74720–74721 and 74734–74735 (call sites), and line 50264 (stale test). (b) BEFORE (74422):
```
const BB_H2_MODEL_SAMPLE_SIZE = 5;
```
(c) AFTER (74422):
```
const BB_H2_MODEL_SAMPLE_SIZE = BB_LIVE_FORM_WINDOW;
```
BEFORE (50264):
```
assert(bbH2PersistModelHistory(_h2PersistRoot, "A", _h2ModelRows) === 5 && _h2PersistRoot.A.overall.h2RecentGameRows5.length === 5 && _h2PersistRoot.A.overall.h2ModelScored5.length === 5, "2H persisted model history is capped at the same five observations");
```
AFTER (50264):
```
assert(bbH2PersistModelHistory(_h2PersistRoot, "A", _h2ModelRows) === 8 && _h2PersistRoot.A.overall.h2RecentGameRows5.length === 8 && _h2PersistRoot.A.overall.h2ModelScored5.length === 8, "2H persisted model history keeps the same newest-ten observations");
```
BEFORE (74572):
```
return out.slice(0, Math.max(0, Math.min(5, Number(limit) || 5)));
```
AFTER (74572):
```
return out.slice(0, Math.max(0, Math.min(BB_LIVE_FORM_WINDOW, Number(limit) || BB_LIVE_FORM_WINDOW)));
```
BEFORE (74583):
```
const take = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min(5, Math.floor(Number(limit))) : 5, seen = new Set, out = [];
```
AFTER (74583):
```
const take = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min(BB_LIVE_FORM_WINDOW, Math.floor(Number(limit))) : BB_LIVE_FORM_WINDOW, seen = new Set, out = [];
```
Lines 74720, 74721, 74734 and 74735: replace the final argument `5` of each `bbNCAASecondHalfSeriesForSide(…, 5)` / `bbRecentSecondHalfSeries(…, 5, root)` call with `BB_LIVE_FORM_WINDOW`.
(d) Application steps: 1. Replace line 74422 (`BB_LIVE_FORM_WINDOW` is a global constant declared at line 19653, in an earlier script block, so it is defined when this line runs). 2. Apply the builder and call-site changes so the fetched history can supply up to ten rows. 3. Replace the stale assertion at line 50264. 4. Keep the minimum-sample checks `aRows.length < 5` (lines 74741, 74745, 74765): they are a minimum, not the window. (e) Related items: the manual 2H path counts as valid only with exactly `BB_H2_DISPLAY_SAMPLE_SIZE` (20) values per box (lines 74706–74707), while the shared series guard truncates every 2H box to 10 values (`LAST5_MAX_GAMES`, line 41137), so typed 2H histories are never used; the owner should decide the intended manual length. The stale golden test at line 50357 mocks the retired quarter-index source of `bbRecentSecondHalfSeries` and fails independently of the window. Issue 10 and Issue 23 (other components capped at five games against D03); the field names ending in "5" (`h2ModelScored5`, `h2RecentGameRows5`) are legacy names and need not change. (f) Test procedure (network blocked): 1. `node evidence/browser/run-eval.js <edited index.html> evidence/browser/t1.js`; expected model `[40.25 … 47.25]` (8 values). Verified for the constant on the scratch copy `evidence/fixcheck/index-h2.html`, output `evidence/browser/h2-window-fixed.out`. 2. `node evidence/browser/run-math.js <edited index.html>`; expected: neither 2H window assertion in the failure list (the scratch copy drops from 9 to 8 failures; the rest are separate findings). 3. `node tests/run-l20-core-tests.js`; expected: all pass.
    * Improvement after the fix: Before: with eight second halves on file, the 2H projection uses five (mean 42.25). After: it uses all eight, up to the ten-game window (mean 43.75), consistent with the FT and 1H projections.

Issue 27:
Name: Golden math suite still asserts five recency weights, an id lock for a retired youth league and a retired diagnosis wording, so three checks fail on correct code
1. [Low] [CONFIRMED BUG] Golden math suite still asserts five recency weights, an id lock for a retired youth league and a retired diagnosis wording, so three checks fail on correct code

    * Location: >> index.html, `window.__BB_RUN_MATH_TESTS__` (line 50217): assertion line(s) 51123 (recency weights), 52059–52060 (retired youth key) and 52133 (diagnosis wording; the test's own call at 52130 writes "last games A"); resolver `bbResolveRecencyWeights` line(s) 31478–31489 (CLIENT-#194, read only); retired-league list `BB_RETIRED_NO_HISTORY_LEAGUES` line(s) 14385 (D20)
    * Why it’s an issue: Classification CONFIRMED BUG (test tooling). (1) What the code does now: line 51123 asserts `bbResolveRecencyWeights(null, "nba", "ft").length === 5` ("…equal weights for the hidden five-game horizon"). Under the owner's Last-10 order (D03) and the locked CLIENT-#194 fix, the resolver returns one weight for each of the `BB_LIVE_FORM_WINDOW` (10) games. Lines 52059–52060 assert that `international_u20_international_friendly_games` locks to SofaScore id 27251, but that key is in `BB_RETIRED_NO_HISTORY_LEAGUES` (line 14385, D20: retired no-history leagues are hidden on purpose), and `ssResolveCompetition` returns `source: "retired-no-history-provider"` for it. Line 52133 expects the Sportradar diagnosis to contain "last five games A", but the test itself records the failure as `srDiagNote("last games A", …)` (line 52130), matching the shipped wording (lines 69007–69012). (2) How it executes: `__BB_RUN_MATH_TESTS__()` reports all three checks as failed on every run. (3) What it should do: assert the shipped, owner-approved behaviour: ten equal weights, and no provider lock for a retired league. (4) Why it matters: permanent false failures hide real regressions in the same report (Issues 21 and 26 and the remaining failures). (5) Affected: the golden math suite only; no prediction path calls it. (6) Dependencies: `bbResolveRecencyWeights`, `ssResolveCompetition`, `bbIsRetiredNoHistoryLeague`.
    * Proof: Executed. (a) `evidence/browser/run-math.js` (headless Chromium, every non-`file://` request aborted) lists all three checks among the 9 failures of the shipped suite (`evidence/browser/math-suite.out`): "Priority 3 ignores legacy recency profiles and returns equal weights for the hidden five-game horizon", "a youth key whose catalogue name carries no age group still locks to its id" and "diagnosis shows quarter-lookup results and request errors: … last games A: Sportradar HTTP 500". (b) `evidence/browser/t2.js` evaluated in the same offline page (`evidence/browser/stale-tests.out`): `"w1len": 10`, `"w2allOnes": true`, `"retired": true`, `"resolve": {"id": null, "source": "retired-no-history-provider"}`. (c) With the three corrections below on a scratch copy (`evidence/fixcheck/index-stale.html`), all three checks pass and the suite drops from 9 to 6 failures (`evidence/browser/math-fixed-stale.out`).
    * Damage to the engine: No prediction changes. The golden suite reports three permanent false failures.
    * Permanent fix: (a) index.html, lines 51123, 52060 and 52133. (b) BEFORE (51123):
```
assert(bbResolveRecencyWeights(null, "nba", "ft").length === 5 && bbResolveRecencyWeights([ 1.35, 1.2, 1.05, .9 ], "nba", "ft").every(w => w === 1), "Priority 3 ignores legacy recency profiles and returns equal weights for the hidden five-game horizon");
```
(c) AFTER (51123):
```
assert(bbResolveRecencyWeights(null, "nba", "ft").length === BB_LIVE_FORM_WINDOW && bbResolveRecencyWeights([ 1.35, 1.2, 1.05, .9 ], "nba", "ft").every(w => w === 1), "Priority 3 ignores legacy recency profiles and returns equal weights across the live Last-10 window");
```
BEFORE (52060):
```
assert(_rG.id === "27251" && _rG.source === "league-id", "a youth key whose catalogue name carries no age group still locks to its id");
```
AFTER (52060):
```
assert(_rG.id === null && _rG.source === "retired-no-history-provider", "a retired youth key (D20) never locks to a provider id");
```
Line 52133: replace `_dx.indexOf("last five games A: Sportradar HTTP 500")` with `_dx.indexOf("last games A: Sportradar HTTP 500")`; the rest of the line is unchanged.
(d) Application steps: 1. Replace the three lines. 2. Change nothing in `bbResolveRecencyWeights` (locked) or in the retired list. (e) Related items: Issue 21 (the `#310` registry check, line 51663, fails because of the undefined `ncaa_women` source; confirmed failing in the same browser run), Issue 26 (the 2H window assertions), Issue 16 and Issue 24 (other stale self-tests). The remaining failures ("28 Oct 2026 regression block threw", "H2H: stored and incoming events…", "match wipe… 2H combined line", "2H history keeps the exact integer box score…") are not covered by this issue. (f) Test procedure (network blocked): 1. `node evidence/browser/run-math.js <edited index.html>`; expected: none of the three checks in the failure list. 2. `node tests/run-inline-script-syntax.js`; expected: all inline scripts parse. (g) Adjacent behaviour: no engine code changes.
    * Improvement after the fix: Before: the shipped suite reports these three checks as failed on correct code. After: all three pass, so the suite's remaining failures point only at real problems.

Issue 28:
Name: Pace-adjusted period projection averages up to 20 games instead of the live Last-10 window and feeds the live quarter shares; two self-tests fail against it
1. [Medium] [CONFIRMED BUG] Pace-adjusted period projection averages up to 20 games instead of the live Last-10 window and feeds the live quarter shares; two self-tests fail against it

    * Location: >> index.html, `getPeriodAdvancedSeries` line(s) 52293–52524 (`accepted.slice(0, 20)` at 52484); `bbComputePaceAdjustedMatchupProjection` line(s) 53065–53447 (`clean` at 53066, `mean` at 53095, `paceWeightedRating` at 53097, pace de-duplication at 53167–53168); live consumer `bbPaceAuditBuildQuarterProjectionBundle` line(s) 52878–52988 (call at 52902), quarter-share use in the quarter model line(s) 8503–8516; self-tests `bbP2FixSelfTest` line(s) 53462–53699 (checks at 53493 and 53543) and `bbStage9AdvancedStatsSelfTest` (check at 54122); constant `BB_LIVE_FORM_WINDOW` line(s) 19653
    * Why it’s an issue: Classification CONFIRMED BUG, a conformance defect against design decision D03 ("Live Last-10 everywhere"). (1) What the code does now: `getPeriodAdvancedSeries` keeps up to 20 validated possession observations per team (line 52484), and `bbComputePaceAdjustedMatchupProjection` averages ratings and pace over up to 20 games (lines 53066, 53095, 53097, 53167–53168). Its own comment (line 53069) says "the window is the Last-10 input window", but no code applies it. (2) How it executes: the FT use of this projection is fenced as a challenger (CLIENT-#106, line 73484). The period-native bundle, however, is live: `bbPaceAuditBuildQuarterProjectionBundle` runs it for Q1–Q4 (line 52902), and when the bundle reconciles, the quarter model replaces its quarter shares with the bundle's quarter totals (`res.meta.p1QuarterProjectionUsed = true`, lines 8503–8509). Those shares drive the Q1–Q4, highest/lowest-quarter and Q1 team-total projections. (3) What it should do: under D03 every projection input uses up to `BB_LIVE_FORM_WINDOW` (10) games. (4) Why it matters: when period-native possession data exist, the live quarter shares are computed from as many as 20 games, so quarter picks use a different window from the rest of the engine. The code also matches neither of its self-tests, which expect a five-game window (`bbP2FixSelfTest`: "Possession-weighted offenseA uses only the newest five observations (110)", "Longer provider arrays are truncated to the same five-game model input"; `bbStage9AdvancedStatsSelfTest`: an expected newest-five average of 120). (5) Affected: quarter-share-based markets whenever the P1 quarter bundle is eligible; the challenger FT projection. (6) Dependencies: `bbPaceAuditBuildQuarterProjectionBundle`, `bbP2ApplyThinSampleGate`, `bbBuildMultiHorizonProfile`.
    * Proof: Executed. `evidence/browser/t6.js`, evaluated by `evidence/browser/run-eval.js` in the pinned page loaded in headless Chromium with every non-`file://` request aborted, calls the shipped `bbComputePaceAdjustedMatchupProjection` with 12 aligned games per team, where the three newest offensive ratings are 30 points higher. Output (`evidence/browser/adv-window.out`): `"sampleA": 12, "offenseA": 107.5`, i.e. (3×130 + 9×100)/12, all twelve games. It also reports the shipped self-test failures: `bbP2FixSelfTest` fails 2 checks and `bbStage9AdvancedStatsSelfTest` fails 1. With the fix below on a scratch copy (`evidence/fixcheck/index-adv.html`), the same script prints `"sampleA": 10, "offenseA": 109` (the newest ten) and both self-tests pass with 0 failures (`evidence/browser/adv-window-fixed.out`).
    * Damage to the engine: Live quarter shares can rest on up to 20 games while every other projection uses ten. The challenger FT projection and its diagnostics use the same over-long window.
    * Permanent fix: (a) index.html, lines 52484, 53066, 53095, 53097, 53167, 53168 (code) and 53493, 53543, 54122 (self-test expectations). (b) BEFORE → (c) AFTER:
```
52484  const selected = accepted.slice(0, 20);
   →   const selected = accepted.slice(0, BB_LIVE_FORM_WINDOW);
53066  const clean = arr => Array.isArray(arr) ? arr.slice(0, 20).map(Number) : [];
   →   const clean = arr => Array.isArray(arr) ? arr.slice(0, BB_LIVE_FORM_WINDOW).map(Number) : [];
53095  const mean = xs => xs.slice(0, 20).reduce((a, b) => a + b, 0) / Math.min(20, xs.length);
   →   const mean = xs => xs.slice(0, BB_LIVE_FORM_WINDOW).reduce((a, b) => a + b, 0) / Math.min(BB_LIVE_FORM_WINDOW, xs.length);
53097  const r = ratings.slice(0, 20), w = paces.slice(0, 20);
   →   const r = ratings.slice(0, BB_LIVE_FORM_WINDOW), w = paces.slice(0, BB_LIVE_FORM_WINDOW);
53167  (both occurrences in the line) series.eventKeys.slice(0, 20) / series.eventIds.slice(0, 20)
   →   series.eventKeys.slice(0, BB_LIVE_FORM_WINDOW) / series.eventIds.slice(0, BB_LIVE_FORM_WINDOW)
53168  const values = Array.isArray(series && series.pace) ? series.pace.slice(0, 20) : [];
   →   const values = Array.isArray(series && series.pace) ? series.pace.slice(0, BB_LIVE_FORM_WINDOW) : [];
53493  check("Possession-weighted offenseA uses only the newest five observations (110)", pA.eligible && Math.abs(pA.offenseA - 110) < 1e-9, pA.offenseA);
   →   check("Possession-weighted offenseA uses the newest observations up to the Last-10 window (108)", pA.eligible && Math.abs(pA.offenseA - 108) < 1e-9, pA.offenseA);
53543  check("Longer provider arrays are truncated to the same five-game model input", tExtra.eligible === true && tExtra.sampleA === 5 && tExtra.sampleB === 5 && …
   →   check("Longer provider arrays are consumed up to the Last-10 window", tExtra.eligible === true && tExtra.sampleA === 8 && tExtra.sampleB === 8 && …   (rest of the line unchanged)
54122  … && Math.abs(longP.offenseA - 120) < 1e-9 && …
   →   … && Math.abs(longP.offenseA - 112.5) < 1e-9 && …   (rest of the line unchanged)
```
(d) Application steps: 1. Apply the six code replacements. 2. Update the three self-test expectations as shown (108, 8 and 112.5 are the newest-ten results for those fixed inputs, which are all ten games or fewer). 3. Keep the alignment bound `n <= 20` in `_seriesAligned` (line 53072): it validates input length and is not the averaging window. (e) Related items: Issue 10, Issue 23 and Issue 26 (other components off the Last-10 window); `selectedFeatures` (line 52486) and `avgFeature` (line 53306) keep five games for the four-factor diagnostics, which are descriptive only. (f) Test procedure (network blocked): 1. `node evidence/browser/run-eval.js <edited index.html> evidence/browser/t6.js`; expected `"sampleA": 10, "offenseA": 109`, `p2FixFailed: []`, `stage9Failed: []`. 2. `node tests/run-inline-script-syntax.js`; expected: all inline scripts parse. (g) Adjacent behaviour: inputs of ten games or fewer give identical results; the fenced FT challenger remains unserved.
    * Improvement after the fix: Before: a team with 12 period-native observations is projected from all 12 (offense 107.5). After: from its newest 10 (offense 109), like every other Last-10 projection, and both self-tests pass.

Issue 29:
Name: Fetch progress messages say the engine is building "last-five form" while it builds the Last-10 window
1. [Low] [WRONG WORD] Fetch progress messages say the engine is building "last-five form" while it builds the Last-10 window

    * Location: >> index.html, InCrowd (EuroLeague/EuroCup) fetch line(s) 65009; KBL fetch line(s) 66445; Sportradar fetch line(s) 66684; window constant `BB_LIVE_FORM_WINDOW` line(s) 19653
    * Why it’s an issue: Classification WRONG WORD. (1) What the text says now: during "Fetch Stats" the status line shows "Building recent games for last-five form from Incrowd feeds..." (line 65009), "…from KBL match list..." (line 66445) and "…from Sportradar results..." (line 66684). (2) How it executes: these messages appear in `#fetchStatus` (via `setStatusHTML`) while the provider paths build each team's strict current-season Last-10 window, which the L10 completeness gate later requires in full (`bbApplyL10CompletenessGate`, line 40651: `required = 10`). (3) What it should say: "Last-10 form", matching D03 and the field labels and validation messages elsewhere ("⚠ Last-10 input validation", lines 65320, 66643, 66924). (4) Why it matters: the owner and any reviewer reading the progress line are told the engine uses five games when it uses ten. (5) Affected: the status text of three provider fetch paths. (6) Dependencies: none.
    * Proof: Static code proof. Line 65009: `setStatusHTML('<span class="spinner"></span>Building recent games for last-five form from Incrowd feeds...', "loading");`; line 66445: `…for last-five form from KBL match list...`; line 66684: `…for last-five form from Sportradar results...`. `BB_LIVE_FORM_WINDOW = 10` (line 19653) and the completeness gate requires 10 values per series (line 40651).
    * Damage to the engine: No calculation is affected. Three user-visible progress messages state the retired five-game window.
    * Permanent fix: (a) index.html, lines 65009, 66445 and 66684. (b) BEFORE: `…Building recent games for last-five form from Incrowd feeds...` / `…from KBL match list...` / `…from Sportradar results...` (c) AFTER: `…Building recent games for Last-10 form from Incrowd feeds...` / `…Building recent games for Last-10 form from KBL match list...` / `…Building recent games for Last-10 form from Sportradar results...` (d) Application steps: 1. In each of the three lines replace the words "last-five form" with "Last-10 form"; change nothing else on the line. (e) Related items: the H2H input labels "Last 5 H2H…" (lines 14970–14993) are correct under D03 ("H2H stays Last 5") and are not changed. (f) Test procedure (network blocked): 1. Run `node tests/run-inline-script-syntax.js`; expected: all inline scripts parse. 2. `grep -n "last-five form" index.html`; expected: no matches. (g) Adjacent behaviour: no logic changes.
    * Improvement after the fix: Before: the fetch progress line announces a five-game form window. After: it names the Last-10 window the engine actually builds.

Issue 30:
Name: Two Portugal cups, and two Kazakhstan league keys, share one Sportradar tournament id, and only the FIBA pair with the same defect is blocked, so a fixture in either cup loads the other cup's games as its history
1. [Medium] [CONFIRMED BUG] Two Portugal cups, and two Kazakhstan league keys, share one Sportradar tournament id, and only the FIBA pair with the same defect is blocked, so a fixture in either cup loads the other cup's games as its history

    * Location: >> index.html, `SR_LEAGUES` line(s) 66932–67953 (`portugal_taca_de_portugal` at 67357–67360 and `portugal_taca` at 67937–67940, both `ut: [ 35647 ]`, `sids: [ 137310 ]`; `kazakhstan_national_league` at 67305–67308 and `kazakhstan_champ` at 67713–67716, both `ut: [ 48717 ]`, `sids: [ 135661 ]`); `srLoadGamesForStats` line(s) 68902–69224 (hard-coded ambiguity guard at 68904–68907, same-competition filters at 69102 and 69130); `fetchSportradarCore` stat filter line(s) 66706–66707; `bbLedgerCompetitionMatchesLeague` line(s) 76193 onward (`sportradar:ut:` branch at 76217–76220)
    * Why it’s an issue: Classification CONFIRMED BUG, a conformance defect against strict competition identity (D04 strict current-season history from the selected competition). (1) What the code does now: `SR_LEAGUES` gives "Portugal - Taca da Liga" (`portugal_taca`) and "Portugal - Taca de Portugal" (`portugal_taca_de_portugal`) the same unique-tournament id 35647 and season 137310. These are two different competitions (the league cup and the national cup), so at least one of the two rows is wrong. "Kazakhstan - Basketball Championship" (`kazakhstan_champ`) and "Kazakhstan - National League" (`kazakhstan_national_league`) also share UT 48717 / season 135661. The same defect existed for the FIBA Asia Champions Cup and the FIBA Oceania Championship (UT 949 / season 6461); the code recognises it and refuses to load those two leagues (lines 68904–68907, "ambiguous … Verified mapping required; no games were loaded"). The guard names those two keys only and was not extended to the other two pairs. (2) How it executes: both Portugal keys and both Kazakhstan keys route to Sportradar (`bbResolveHistoryProvider` returns `sportradar`). When the provider's match object carries its unique-tournament id (`m._utid`, read first at line 68396), `srNormalizeMatch` keeps it as the event's `utid`, and the history filters accept every game whose `utid` is in the requested key's `ut` list (lines 69102, 69130 and 66706–66707). A UT-35647 game is therefore accepted as same-competition history for both Portugal keys. `bbLedgerCompetitionMatchesLeague` also accepts `sportradar:ut:35647` for both keys (line 76219). Only when the match object has no tournament id does `srRegisteredUtidForSeason` fail closed, because it requires one owner (lines 68278–68286). (3) What it should do: a league whose tournament id belongs to more than one league key must be refused, as the FIBA pair is, until the owner supplies the verified id. (4) Why it matters: the Last-10, H2H, quarter shares and ledger rows of one cup are built from the other cup's games, while the history is labelled as verified for the selected competition. (5) Affected: every fixture fetched under either Portugal cup or either Kazakhstan key. Whether the two Kazakhstan keys are aliases of one competition was not determined; if they are, their shared id is correct but the duplicate key still splits one competition across two labels. (6) Dependencies: Sportradar unique-tournament and season ids.
    * Proof: Executed. `evidence/browser/t7.js`, evaluated by `evidence/browser/run-eval.js` in the pinned page loaded in headless Chromium with every non-`file://` request aborted (5 blocked), output `evidence/browser/sr-dup.out`. `SR_LEAGUES` returns `{ut:[35647], sids:[137310]}` for both Portugal keys and `{ut:[48717], sids:[135661]}` for both Kazakhstan keys. The shipped `srNormalizeMatch` on a finished match carrying `_utid: 35647` returns `utid "35647"`, and the same-competition test used at line 69130 accepts it for both `portugal_taca` and `portugal_taca_de_portugal` (`acceptedAsSameCompetition: true`, likewise for both Kazakhstan keys). Without `_utid`, `srRegisteredUtidForSeason` returns `""` for all four keys and the game is rejected. `bbResolveHistoryProvider` returns `sportradar` for all four. The option labels read "Portugal - Taca da Liga", "Portugal - Taca de Portugal", "Kazakhstan - Basketball Championship" and "Kazakhstan - National League". The duplicate scan `evidence/sr-table.py` (output `evidence/sr-table.out`) finds 255 rows and exactly three shared tournament ids: 949, 48717 and 35647. Which competition Sportradar's UT 35647 really is was not checked, because no request may be sent to the provider.
    * Damage to the engine: A Taça da Liga or Taça de Portugal fixture is projected from the other cup's games, or from a mix of both, and its picks and ledger rows are labelled as verified history for the selected cup.
    * Permanent fix: (a) index.html, `srLoadGamesForStats`, lines 68904–68905 (replace the hard-coded pair with a check that any shared tournament id refuses the load). (b) BEFORE:
```
if (_requestedKey === "international_fiba_asia_champions_cup" || _requestedKey === "international_fiba_oceania_championship") {
window.__bbSrCompetitionMappingError = "Sportradar mapping for " + _requestedKey + " is ambiguous: UT 949 / season 6461 is assigned to two distinct competitions. Verified mapping required; no games were loaded.";
```
(c) AFTER:
```
const _reqUts = ((SR_LEAGUES[_requestedKey] || {}).ut || []).map(String);
const _sharedOwners = Object.keys(SR_LEAGUES).filter(k => k !== _requestedKey && ((SR_LEAGUES[k] || {}).ut || []).some(u => _reqUts.includes(String(u))));
if (_sharedOwners.length) {
window.__bbSrCompetitionMappingError = "Sportradar mapping for " + _requestedKey + " is ambiguous: UT " + _reqUts.join("/") + " is also assigned to " + _sharedOwners.join(", ") + ". Verified mapping required; no games were loaded.";
```
(d) Application steps: 1. Replace lines 68904–68905 with the four lines shown; lines 68906–68907 (`throw …` and `}`) stay. 2. The FIBA pair stays blocked, because the computed check also finds UT 949. 3. When the owner has the verified Sportradar ids, correct the wrong `ut`/`sids` row for one Portugal cup (lines 67358–67359 or 67938–67939). If the two Kazakhstan keys are one competition, retire one key under D20 instead; if they are two, correct one row. The guard then lets each corrected league load again without further code changes. (e) Related items: Issue 22 (wrong provider id in a static map). The fixture list and live polling for these keys read the same `ut` list and are corrected by step 3. (f) Test procedure (network blocked): 1. Run `node tests/run-inline-script-syntax.js`; expected: all inline scripts parse. 2. In the offline page, call `srLoadGamesForStats("portugal_taca", "A", "B")`; expected: it rejects before any request with the "ambiguous: UT 35647 is also assigned to portugal_taca_de_portugal" message, and the same for the other Portugal key and both Kazakhstan keys. 3. `srLoadGamesForStats("international_fiba_oceania_championship", …)` still rejects. 4. A key with a unique tournament id (for example `ausnbl`) passes the guard. (g) Adjacent behaviour: leagues with unique tournament ids load as before.
    * Improvement after the fix: Before: a Taça da Liga fixture silently uses whatever UT 35647 serves, which is at most one of the two cups. After: both cups, and both Kazakhstan keys, are refused with a clear mapping message until the owner corrects the ids, as the FIBA pair already is.

Issue 31:
Name: The live H1 volatility limit is re-estimated from this device's own settled picks and changes H1 confidence grades and trap checks without going through evidence promotion
1. [Medium] [CONFIRMED BUG] The live H1 volatility limit is re-estimated from this device's own settled picks and changes H1 confidence grades and trap checks without going through evidence promotion

    * Location: >> index.html, `getEmpiricalH1VolatilityScale` line(s) 74031–74123 (settled-pick residual ratio at 74054–74106); `getMarketVolLimit` line(s) 74124–74142 (H1 branch at 74134–74137, call at 74136); consumers: `compute1HProjection` volatility limit at 73776 and ratios at 73897–73904; H1 confidence inputs at 78050 and 78086, H1 team inputs at 78140, 78153, 78161 and 78174; `detectTrapMeta` volatility ratio at 55725–55727; `getConfidenceGrade` volatility ratio at 56257 onward; golden assertion at 50884
    * Why it’s an issue: Classification CONFIRMED BUG, a conformance defect against design decision D13 ("Learned settings reach live picks only through the evidence-engine promotion path", lock CLIENT #197: "the only path by which learned settings change live picks: VALIDATED -> CANARY … -> CHAMPION, automatic rollback"). (1) What the code does now: `getMarketVolLimit(league, "h1")` multiplies the league volatility limit by `getEmpiricalH1VolatilityScale(...)`. That function reads every settled FT and H1 pick in the device's tracker for the current competition and season, computes the residual (actual result minus the line at pick time) for events that have both an FT and an H1 pick, takes the ratio of the H1 residual standard deviation to the FT one, and moves the documented prior √0.5 ≈ 0.707 toward that ratio with weight n/(n+20), clamped to 0.45–0.90 (lines 74099–74107). (2) How it executes: every Run calls `compute1HProjection` (volatility limit at line 73776) and the pick assembly, which passes `getMarketVolLimit(league, "h1")` to the H1 and H1 team confidence grades (lines 78050, 78086, 78140–78174). `detectTrapMeta` divides the observed volatility by the same limit and raises a line-trap flag when the ratio is at least `trapVolRatioThreshold` (1.15) and the line has moved against the pick (lines 55725–55736). (3) What it should do: a value learned from outcomes may reach live picks only after the evidence engine has validated it and promoted it through canary to champion. Until then live picks use the documented prior, as the 2H market already does (`BB_H2_VOL_SCALE_PRIOR`, line 74139, and golden assertion 50233 "2H volatility uses its explicit neutral prior rather than H1 empirical calibration"). (4) Why it matters: the H1 grade and trap inputs drift with whatever picks this device has settled. There is no validation, canary, rollback, provenance stamp or off switch, so a run of unusual results silently loosens or tightens H1 risk checks. (5) Affected: H1 total, H1 Team A and H1 Team B confidence grades and line-trap flags, in every league with a competition and season id. (6) Dependencies: `AppState.tracker.state` active and archived picks, `actualForMarket`, `bbModelCompetitionId`, `bbModelSeasonId`.
    * Proof: Executed. `evidence/browser/t10.js`, evaluated by `evidence/browser/run-eval.js` in the pinned page loaded in headless Chromium with every non-`file://` request aborted (5 blocked), output `evidence/browser/h1-vol-learned.out`. With an empty tracker, `getMarketVolLimit("nba", "h1")` = 13.9943 (scale 0.7071, the prior). After 30 settled events, each with an FT and an H1 pick whose H1 residuals vary as much as the FT residuals, the same call returns 17.4723 (scale 0.8828), +24.85 %, with no promotion step involved. Hand-computed effect on the trap check (`detectTrapMeta`, line 55727): an H1 pick with observed volatility 17.0 gives 17.0 / 13.9943 = 1.215 ≥ 1.15 (volatility risk, trap flag possible) with the prior limit, but 17.0 / 17.4723 = 0.973 < 1.15 (no volatility risk) with the learned limit. The tracker was restored after the probe.
    * Damage to the engine: H1 confidence grades and H1 line-trap flags depend on the device's private pick history instead of a validated, promoted setting, so two devices can grade the same H1 pick differently and a streak of results can switch trap protection off.
    * Permanent fix: (a) index.html, `getMarketVolLimit`, line 74136 (code), and the golden assertion message at line 50884. (b) BEFORE:
```
74136  const h1Scale = getEmpiricalH1VolatilityScale(lk, bbModelCompetitionId(_volRoot), bbModelSeasonId(_volRoot));
50884  assert(Number.isFinite(h1) && h1 / v >= .45 && h1 / v <= .9, "H1 volatility limit uses empirical scale constrained around the documented sqrt(0.5) prior");
```
(c) AFTER:
```
74136  const h1Scale = BB_H1_VOL_SCALE_PRIOR;
50884  assert(Number.isFinite(h1) && Math.abs(h1 / v - BB_H1_VOL_SCALE_PRIOR) < 1e-9, "H1 volatility limit uses the documented sqrt(0.5) prior until an evidence-promoted value exists");
```
(d) Application steps: 1. Replace line 74136 as shown; `_volRoot` on line 74135 becomes unused and may stay. 2. Replace the assertion at line 50884 as shown. 3. Keep `getEmpiricalH1VolatilityScale` unchanged: it can feed the evidence engine as a candidate setting, which is then promoted through VALIDATED → CANARY → CHAMPION like other learned settings. (e) Related items: none in the issues list. (f) Test procedure (network blocked): 1. Run `node tests/run-inline-script-syntax.js`; expected: all inline scripts parse. 2. Re-run `evidence/browser/t10.js` on the edited file; expected: `h1LimitNoHistory` and `h1LimitWith30SettledPairs` are both 13.9943, change 0 %. 3. Run the golden suite (`evidence/browser/run-math.js`); expected: the edited assertion passes and the failure count does not rise. (g) Adjacent behaviour: FT, team, quarter, 2H and margin volatility limits do not change.
    * Improvement after the fix: Before: 30 settled pick pairs raised the live H1 volatility limit by 24.85 %, enough to clear the trap flag for an H1 pick with volatility 17.0. After: the live H1 limit stays at the documented prior (13.9943 for the NBA) until the evidence engine promotes a learned value.
