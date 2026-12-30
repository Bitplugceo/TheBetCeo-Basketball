/* Every test file is started by a workflow after a push, a change of the page included. The rule itself, with made-up workflows, stands in run-guard.mjs. Run: node tests/workflows.test.mjs */
import { real, selfCheck } from "./run-guard.mjs"; import fs from "node:fs";
let fail = 0; const ok = (n, c) => { if (!c) { fail++; console.log("  FAIL " + n); } }, R = real(); selfCheck(ok);
ok("every test, .js and .cjs too, is started after a change of the page; never started: " + R.page.lost.join(", "), !R.page.lost.length && R.n > 10); ok("no workflow that a change of the page starts hides a failure: " + R.page.bad.join(" / "), !R.page.bad.length);
{ const root = new URL("../", import.meta.url), dir = new URL(".github/workflows/", root), gone = fs.readdirSync(dir).flatMap((f) => (fs.readFileSync(new URL(f, dir), "utf8").match(/\b(?:tests|tools)\/[\w.-]+\.(?:mjs|cjs|js|py)\b/g) || []).filter((x) => !fs.existsSync(new URL(x, root))).map((x) => f + ": " + x));
  ok("every test that a workflow starts is there; gone: " + gone.join(", "), !gone.length); }
console.log("workflows: " + (fail ? fail + " failed" : R.n + " test files, all started after a change of the page")); if (fail) process.exit(1);
