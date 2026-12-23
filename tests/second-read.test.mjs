/* The two faults of the second read: which teams the past meetings are looked for with, and what a repeated upload sends. Runs the page's own functions. */
import fs from "node:fs"; import vm from "node:vm";
const page = fs.readFileSync(process.env.BB_PAGE || new URL("../index.html", import.meta.url), "utf8"); let pass = 0, fail = 0;
const ok = (t, c, x) => { if (c) pass++; else { fail++; console.log("FAIL: " + t, x === undefined ? "" : JSON.stringify(x)); } };
const cut = (head) => { const i = page.indexOf(head); if (i < 0) throw new Error("not found: " + head); const end = /\n(?:async )?function /g; end.lastIndex = i + 5; return page.slice(i, end.exec(page).index) + "\n"; };
const pair = (meta, teams, root) => vm.runInNewContext(`let selectedTeamIds = ${JSON.stringify(teams)};\n` + cut("function bbH2HCleanId(") + cut("function bbH2HTargetPair(") + "\nbbH2HTargetPair(root)", {
  root, window: {}, document: { getElementById: () => ({ value: "nba" }) }, normalizeLeagueKey: (v) => v, getCurrentFixtureMeta: () => meta });
let r = pair({ homeId: "1", awayId: "2", homeAwayReversedWarning: false }, { A: "1", B: "2" }); ok("teams as in the fixture list", r.verified && r.teamAId === "1" && r.teamBId === "2", r);
r = pair({ homeId: "1", awayId: "2", homeAwayReversedWarning: true }, { A: "2", B: "1" }); ok("teams the other way round are still known", r.verified && r.teamAId === "2" && r.teamBId === "1", r);
r = pair({}, { A: null, B: null }); ok("no team chosen: nothing is made up", !r.verified, r);
/* the first upload fails, a newer result is saved, then the second try comes */
const timers = [], calls = []; let boom = true;
const box = { console, setTimeout: (f) => { timers.push(f); }, renderTrackerAnalytics() {}, isTrackerStateMeaningfullyEmpty: () => false, trackerDebug() {}, bbSetTrackerSyncError() {}, bbTrackerSyncErrorLabel: String, bbScheduleSyncRetry() {}, g_trackerSaveFailureCount: 0, g_trackerSaveInFlight: false, g_bbTk3Mode: "v3", g_bbTk3Cache: {}, g_trackerSaveVersion: 1,
  bbTk3PushDelta: async (st) => { calls.push(st.mark); if (boom) { boom = false; throw new Error("odd answer"); } return { ok: true }; } };
box.now = { mark: "old" }; vm.createContext(box); vm.runInContext(cut("async function pushTrackerStateToServer(") + "\nasync function flushTrackerSave() { return pushTrackerStateToServer(now); }", box);
await vm.runInContext("pushTrackerStateToServer(now)", box); box.now = { mark: "new" }; ok("one second try is planned", timers.length === 1, timers.length);
for (const f of timers) f(); await new Promise((s) => setTimeout(s, 20)); ok("the second try sends the newest tracker", calls.join() === "old,new", calls);
console.log("second read: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
