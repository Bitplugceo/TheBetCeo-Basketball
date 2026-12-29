/* LOCKED NOTES of the second round: LOCKED #1576 (issue 1098) */
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const source = fs.readFileSync("index.html", "utf8");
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
assert.deepEqual(got, ["pending-later:ft","pending-early:ft","live-game:ft","settled-later:ft","settled-game:h1","settled-game:q1"]);
const transition = [
 {eventId:"same-game",matchupKey:"x vs y",start:100,resultStatus:"pending",marketKey:"ft"},
 {eventId:"same-game",matchupKey:"x vs y",start:100,resultStatus:"loss",marketKey:"q1"},
 {eventId:"other",start:90,resultStatus:"pending",marketKey:"ft"}
];
let before = context.sorter(transition);
assert.equal(before[0].resultStatus, "pending", "pending picks remain above settled picks");
transition[0].resultStatus = "win";
const after = context.sorter(transition);
assert.equal(after[0].eventId, "other", "the remaining pending game stays above settled rows");
assert.deepEqual(after.filter(p => p.eventId === "same-game").map(p => p.marketKey), ["ft","q1"], "once settled, same-game markets group together in the settled section");
assert.ok(after.slice(1).every(p => p.resultStatus !== "pending"), "settled rows remain below pending rows");
/* the real groups: open, live (by its start time), settled; a pick without a result is open */
{ const cut = (n) => { const i = source.indexOf("function " + n + "("); for (let e = source.indexOf("}", i); e > 0; e = source.indexOf("}", e + 1)) { const t = source.slice(i, e + 1); try { new vm.Script(t); return t; } catch (_e) {} } throw new Error(n); }, now = Date.now();
  const real = { Date, Number, String, bbParseEventTimeMs: (v) => typeof v === "number" ? v : Date.parse(v), isTrackedPickLiveOnPage: (p) => p.startTimestamp <= now };
  vm.runInNewContext(["getTrackedPickListGroup", "bbScheduledFixtureStartMs"].map(cut).join("\n") + "\n" + fn + "\nglobalThis.sorter = bbSortTrackedPicksByStatusAndStartTime; globalThis.group = getTrackedPickListGroup;", real);
  const l = [{ eventId: "won", startTimestamp: now - 9e6, resultStatus: "WIN", marketKey: "ft" }, { eventId: "live", startTimestamp: now - 6e5, resultStatus: "pending", marketKey: "ft" }, { eventId: "open", startTimestamp: now + 6e6, marketKey: "ft" }, { eventId: "push", startTimestamp: now + 9e6, resultStatus: "push", marketKey: "ft" }];
  assert.deepEqual(l.map(real.group), [2, 1, 0, 2]); assert.equal(real.sorter(l).map((p) => p.eventId).join(), "open,live,push,won"); }
console.log("Tracker status-preserving ordering tests: 4 passed, 0 failed");