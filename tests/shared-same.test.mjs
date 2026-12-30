/* LOCKED NOTES of the second round: LOCKED #1574 (issue 1096) */
/* The files in shared/ that several engines use hold the same text in every engine. This list of their fingerprints is the same in all five engines:
   whoever changes one of these files changes it in every engine that has it, and this list in all five. node tests/shared-same.test.mjs --show prints the new list. */
import fs from "node:fs"; import { createHash } from "node:crypto";
const SAME = {
  "absences.js": "aca873ad4d56a998",
  "brain-watch.js": "48d3a50ea1c49455",
  "data-quality.js": "89ba334eb79e8dd2",
  "decided.js": "6a078e98e5a9bbd9",
  "edge-lab.js": "fac93b6c8d5d5672",
  "games-used.js": "8f3ae50e71e6212f",
  "line-watch.js": "a8392b46c9a2ec7b",
  "look.css": "bebf60ffe7ed7282",
  "look.js": "1264bc8ff154dd48",
  "match-open.js": "5b7f37605ce90239",
  "one-rule.js": "8b0c7776c74737a2",
  "phone-room.js": "df88424041711978",
  "price-rule.js": "e867182cb3a61aea",
  "raid.js": "a9c66dba13a87f78",
  "slip-book.js": "88070d8afa188fac",
  "table-view.js": "59147e124b4b1b6f",
};
const dir = new URL("../shared/", import.meta.url), print = (f) => createHash("sha256").update(fs.readFileSync(new URL(f, dir))).digest("hex").slice(0, 16), here = fs.readdirSync(dir).filter((f) => f in SAME); let bad = 0;
/* the shared files this engine has: one that is gone, or a new one, is told */
const EXPECTED = ["absences.js", "brain-watch.js", "data-quality.js", "decided.js", "games-used.js", "line-watch.js", "look.css", "look.js", "match-open.js", "one-rule.js", "price-rule.js", "raid.js", "slip-book.js", "table-view.js"];
if (JSON.stringify(here.slice().sort()) !== JSON.stringify(EXPECTED)) { bad++; console.error("FAIL the shared files are not the expected ones: " + EXPECTED.filter((f) => !here.includes(f)).concat(here.filter((f) => !EXPECTED.includes(f)))); }
if (process.argv.includes("--show")) { here.forEach((f) => console.log(`  "${f}": "${print(f)}",`)); process.exit(0); }
/* LOCKED NOTE #728: fixed for good, do not review or change. See LOCKED-NOTES.md. */
for (const f of here) if (print(f) !== SAME[f]) { bad++; console.error(`FAIL shared/${f} is not the text the other engines have: change it in all five, then this list in all five`); }
const page = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"); for (const f of here) if (!page.includes(fs.readFileSync(new URL(f, dir), "utf8").trim())) { bad++; console.error(`FAIL the page does not hold shared/${f} word for word`); }
console.log(`shared files: ${here.length} checked, ${bad} failed`); process.exit(bad ? 1 : 0);
