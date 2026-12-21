import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const source = fs.readFileSync("index.html", "utf8");
assert.ok(source.includes("BB-TRACKER-STATUS-GROUPED-SORT-V2"), "new tracker marker exists");
const start = source.indexOf("function bbSortTrackedPicksByStatusAndStartTime(picks) {");
assert.ok(start >= 0, "tracker sorter exists");
const end = source.indexOf("function isTrackedPickVisibleOnPage", start);
assert.ok(end > start, "tracker sorter end marker exists");
const fn = source.slice(start, end).trim();
const context = {
  bbScheduledFixtureStartMs: p => p.start,
  getTrackedPickListGroup: p => p.resultStatus === "pending" ? (p.live ? 1 : 0) : 2
};
vm.runInNewContext(fn + "\nglobalThis.sorter = bbSortTrackedPicksByStatusAndStartTime;", context);
const rows = [
 {eventId:"settled-later",start:500,resultStatus:"win",marketKey:"ft"},
 {eventId:"pending-early",start:100,resultStatus:"pending",marketKey:"ft"},
 {eventId:"settled-game",start:300,resultStatus:"loss",marketKey:"q1"},
 {eventId:"pending-later",start:400,resultStatus:"pending",marketKey:"ft"},
 {eventId:"settled-game",start:300,resultStatus:"win",marketKey:"h1"},
 {eventId:"live-game",start:200,resultStatus:"pending",live:true,marketKey:"ft"}
];
const got = context.sorter(rows).map(p => p.eventId + ":" + p.marketKey);
assert.deepEqual(got, ["pending-later:ft","pending-early:ft","live-game:ft","settled-game:h1","settled-game:q1","settled-later:ft"]);
const transition = [
 {eventId:"same-game",matchupKey:"x vs y",start:100,resultStatus:"pending",marketKey:"ft"},
 {eventId:"same-game",matchupKey:"x vs y",start:100,resultStatus:"loss",marketKey:"q1"},
 {eventId:"other",start:90,resultStatus:"pending",marketKey:"ft"}
];
let before = context.sorter(transition);
assert.equal(before[0].resultStatus, "pending", "pending picks remain above settled picks");
transition[0].resultStatus = "win";
const after = context.sorter(transition);
assert.deepEqual(after.map(p => p.marketKey), ["q1","ft"], "once settled the pick moves into the settled section and same-game markets group together");
assert.ok(after.every(p => p.resultStatus !== "pending"), "settled section contains only settled picks");
console.log("Tracker status-preserving ordering tests: 3 passed, 0 failed");