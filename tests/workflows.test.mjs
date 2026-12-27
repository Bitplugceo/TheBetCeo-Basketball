/* Every test file is started by a workflow after a push, a change of the page included. The rule itself, with made-up workflows, stands in run-guard.mjs. Run: node tests/workflows.test.mjs */
/* LOCKED NOTE #1338 (LOCKED #1338): issue 2236. Fixed for good, see LOCKED-NOTES.md. */
import { real, selfCheck } from "./run-guard.mjs";
let fail = 0; const ok = (n, c) => { if (!c) { fail++; console.log("  FAIL " + n); } }, R = real(); selfCheck(ok);
ok("#2236 every test, .js and .cjs too, is started after a change of the page; never started: " + R.page.lost.join(", "), !R.page.lost.length && R.n > 10); ok("no workflow that a change of the page starts hides a failure: " + R.page.bad.join(" / "), !R.page.bad.length);
console.log("workflows: " + (fail ? fail + " failed" : R.n + " test files, all started after a change of the page")); if (fail) process.exit(1);
