import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const source = fs.readFileSync("index.html", "utf8");
const start = source.indexOf("function bbSortTrackedPicksByStatusAndStartTime(picks) {");
assert.ok(start >= 0, "tracker sorter exists");
const end = source.indexOf("function isTrackedPickVisibleOnPage", start);
assert.ok(end > start, "tracker sorter end marker exists");
const fn = source.slice(start, end).trim();
const context = { bbScheduledFixtureStartMs: p => p.start };
vm.runInNewContext(fn + "\nglobalThis.sorter = bbSortTrackedPicksByStatusAndStartTime;", context);
const rows = [
 { eventId:"later", start:300, resultStatus:"pending", marketKey:"ft" },
 { eventId:"game-a", start:100, resultStatus:"win", marketKey:"q1" },
 { eventId:"game-b", start:200, resultStatus:"loss", marketKey:"ft" },
 { eventId:"game-a", start:100, resultStatus:"pending", marketKey:"h1" },
 { eventId:"game-a", start:100, resultStatus:"loss", marketKey:"1h" },
];
const got = context.sorter(rows).map(p => p.eventId + ":" + p.marketKey);
assert.deepEqual(got, ["game-a:1h","game-a:h1","game-a:q1","game-b:ft","later:ft"]);
const mixed = context.sorter([{eventId:"g",start:100,resultStatus:"pending",marketKey:"x"},{eventId:"g",start:100,resultStatus:"win",marketKey:"a"},{eventId:"g",start:100,resultStatus:"loss",marketKey:"b"}]);
assert.equal(new Set(mixed.map(p => p.eventId)).size, 1);
console.log("Tracker game-first ordering tests: 2 passed, 0 failed");