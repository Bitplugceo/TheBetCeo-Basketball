/* BB-EVIDENCE-BASE-V2 tests: which records the evidence job downloads again. Test data only. */
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const J = require("../tools/evidence-job.js");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const saved = { batches: { a: { id: "a" }, b: { id: "b" }, c: { id: "c" }, old: { id: "old" } }, up: { a: 100, b: 200, c: 0 } };
const ids = ["a", "b", "c", "d"];
const want = J.needsDownload(ids, { a: 100, b: 250, c: 300, d: 400 }, saved);
ok("unchanged record is not downloaded again", !want.includes("a"));
ok("record written again since it was learnt is downloaded again", want.includes("b"));
ok("record with an unknown write time is downloaded again (never trusted blindly)", want.includes("c"));
ok("new record is downloaded", want.includes("d"));
ok("record kept only in the base (raw copy removed) is not asked for", !want.includes("old"));
ok("a listing without write times downloads everything listed", J.needsDownload(ids, {}, saved).length === 4);
ok("records are learnt in id order, as the storage listing always gave them", J.ordered({ b: 2, a: 1, c: 3 }).join() === "1,2,3");
console.log(`bb evidence-base tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
