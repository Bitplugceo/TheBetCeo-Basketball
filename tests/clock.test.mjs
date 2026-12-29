/* LOCKED NOTES of the second round: LOCKED #1524 (issue 826) */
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
const liveLines = (t) => t.split("\n").filter((l) => !/^\s*#/.test(l));
const dispatchInputs = (t) => { const ls = liveLines(t), on = ls.findIndex((l) => /^on:\s*$/.test(l)); if (on < 0) return null;
  let end = ls.findIndex((l, i) => i > on && /^\S/.test(l)); if (end < 0) end = ls.length;
  const d = ls.findIndex((l, i) => i > on && i < end && /^  workflow_dispatch:\s*$/.test(l)); if (d < 0) return null;
  const inp = ls.findIndex((l, i) => i > d && i < end && /^    inputs:\s*$/.test(l)), out = {};
  if (inp >= 0) for (let i = inp + 1; i < end; i++) { const m = /^      ([A-Za-z0-9_-]+):\s*$/.exec(ls[i]); if (m) out[m[1]] = [];
    else if (/^ {0,5}\S/.test(ls[i])) break;
    else { const o = /^        options:\s*\[(.*)\]\s*$/.exec(ls[i]); if (o && Object.keys(out).length) out[Object.keys(out).at(-1)] = [...o[1].matchAll(/"([^"]*)"|'([^']*)'/g)].map((x) => x[1] ?? x[2]); } }
  return out; };
const runLines = (t) => liveLines(t).map((l) => l.trim()).filter((l) => l.startsWith("run:") || l.startsWith("gh workflow run "));
for (const [f, j] of Object.entries(JOBS)) { const d = dispatchInputs(yml(f)); ok(f + " can be started by the clock", !!d && Object.entries(j.inputs || {}).every(([k, v]) => k in d && (!d[k].length || d[k].includes(String(v))))); }
ok("the daily backtest is named so the clock knows it", /^run-name: "Backtest: /m.test(yml("backtest.yml")));
ok("the clock and the predictor start each other, and themselves", runLines(yml("clock.yml")).includes("run: node tools/clock.mjs") && runLines(yml("clock.yml")).some((l) => l.startsWith("gh workflow run clock.yml ")) && runLines(yml("shadow-slate.yml")).includes("run: node tools/clock.mjs clock.yml") && runLines(yml("shadow-slate.yml")).some((l) => l.startsWith("gh workflow run shadow-slate.yml ")));
{ const r = runLines(yml("clock.yml")), g = r.findIndex((l) => l.includes("games-job.mjs --write")); ok("the hour folds the lines after the names", g >= 0 && r.findIndex((l) => l.includes("line-history-job.mjs --write")) > g); }
console.log(`clock tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
