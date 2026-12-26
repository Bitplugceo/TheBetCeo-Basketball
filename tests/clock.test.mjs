/* The clock: which jobs are late, and that every workflow it starts exists and takes the inputs it sends. */
import fs from "fs"; import { late, JOBS } from "../tools/clock.mjs";
let pass = 0, fail = 0; const ok = (name, good) => { if (good) pass++; else { fail++; console.log("FAIL " + name); } }, H = 3600e3, now = Date.UTC(2026, 11, 22, 11, 30), run = (hoursAgo, x) => Object.assign({ created_at: new Date(now - hoursAgo * H).toISOString(), status: "completed", conclusion: "success", display_title: "" }, x);
const six = JOBS["evidence-engine.yml"], day = JOBS["backtest.yml"], hour = JOBS["shadow-slate.yml"];
ok("late after six hours, not before", late(six, [run(6.1)], now) && !late(six, [run(5.9)], now)); ok("a job that never ran is late", late(six, [], now) && late(day, [], now));
ok("a failed run counts as started, a cancelled or skipped one does not", !late(six, [run(2, { conclusion: "failure" })], now) && late(six, [run(2, { conclusion: "cancelled" }), run(9)], now) && late(six, [run(1, { conclusion: "skipped" })], now));
ok("a run that waits or runs now is not started twice", !late(hour, [run(1.9, { status: "in_progress", conclusion: null })], now) && !late(hour, [run(3, { status: "queued", conclusion: null })], now));
ok("a run stuck for a day does not block the job for ever", late(hour, [run(25, { status: "in_progress", conclusion: null })], now));
ok("once a day, after its hour", late(day, [run(20, { display_title: "Backtest: daily" })], now) && !late(day, [run(5.5, { display_title: "Backtest: daily" })], now) && late(day, [run(6.2, { display_title: "Backtest: daily" })], now));
ok("before its hour yesterday's run is enough", !late(day, [run(29, { display_title: "Backtest: daily" })], Date.UTC(2026, 11, 22, 4)) && late(day, [run(36, { display_title: "Backtest: daily" })], Date.UTC(2026, 11, 22, 4)));
ok("a replay after a push is not the daily backtest", late(day, [run(1, { display_title: "Backtest: replay" })], now));
const yml = (f) => fs.readFileSync(new URL("../.github/workflows/" + f, import.meta.url), "utf8");
for (const [f, j] of Object.entries(JOBS)) { const t = yml(f); ok(f + " can be started by the clock", t.includes("workflow_dispatch:") && Object.keys(j.inputs || {}).every((k) => t.includes("\n      " + k + ":"))); }
ok("the daily backtest is named so the clock knows it", /run-name: "Backtest: /.test(yml("backtest.yml")));
ok("the clock and the predictor start each other, and themselves", yml("clock.yml").includes("node tools/clock.mjs\n") && yml("clock.yml").includes("gh workflow run clock.yml") && yml("shadow-slate.yml").includes("node tools/clock.mjs clock.yml") && yml("shadow-slate.yml").includes("gh workflow run shadow-slate.yml"));
ok("the hour folds the lines after the names", yml("clock.yml").indexOf("games-job.mjs --write") > 0 && yml("clock.yml").indexOf("line-history-job.mjs --write") > yml("clock.yml").indexOf("games-job.mjs --write"));
console.log(`clock tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
