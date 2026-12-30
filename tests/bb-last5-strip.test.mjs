/* LOCKED NOTE #95 (LOCKED #95): fixed for good, see LOCKED-NOTES.md. */
import "./no-pin-open.mjs";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), page = fs.readFileSync(path.join(root, "index.html"), "utf8");
let pass=0, fail=0; const ok=(n,c)=>{if(c)pass++;else{fail++;console.log("FAIL "+n);}};
ok("form window 5", /var BB_LIVE_FORM_WINDOW = 5;/.test(page));
ok("h2h window 5", /const BB_H2H_WINDOW = 5;/.test(page));
ok("one rule last5", /MEETINGS = 5, FORM = 5/.test(page));
ok("no window shadow lane", !/windowSha+dow/.test(page));
console.log(`last5 strip tests: ${pass} passed, ${fail} failed`); if(fail)process.exit(1);
