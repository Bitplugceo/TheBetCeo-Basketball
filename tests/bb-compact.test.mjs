/* The small copies phones keep of finished learner records: nothing the learner reads is lost, prices are not kept,
   and a small copy can never replace the full record. Synthetic data only. */
import { createRequire } from "module";
const C = createRequire(import.meta.url)("../shared/bb-compact.js");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n, x === undefined ? "" : JSON.stringify(x).slice(0, 300)); } };
const now = Date.parse("2026-12-21T20:00:00Z");
const row = (over = {}) => Object.assign({ id: "b1", league: "nba", homeTeam: "H", awayTeam: "A", eventDateMs: now - 20 * 36e5, capturedAtMs: now - 30 * 36e5, originalPredictionIntegrity: "VERIFIED", configSnapshot: { big: "x".repeat(5000) }, modelInputs: { a: 1 },
  sourceSnapshots: { visibleModelInputs: [{ id: "aFTScored", value: "1,2", label: "L" }, { id: "empty", value: "" }] }, fastInputs: { verified: true },
  markets: [{ id: "m1", marketKey: "ft", line: 220.5, projection: 226, pick: "OVER 220.5", side: "OVER", winProbability: 0.66, odds: 1.9, oppositeOdds: 1.8, expectedValuePerUnit: 0.1, result: "WIN", actualValue: 230, features: { bbEvX: 1, huge: "y".repeat(3000), diagnostics: { pace: 99, junk: 1 } } }],
  originalPredictionSnapshot: { snapshotHash: "h0", markets: [{ id: "m1", marketKey: "ft", line: 220.5, projection: 226, side: "OVER", junk: 1, features: { configFingerprint: "cf" } }] } }, over);
const s = C.compact(row(), o => "H" + JSON.stringify(o).length, now), m = s.markets[0];
ok("marked as a small copy and far smaller", s.compact === 1 && JSON.stringify(s).length * 5 < JSON.stringify(row()).length);
ok("everything the learner reads is kept", m.line === 220.5 && m.projection === 226 && m.side === "OVER" && m.winProbability === 0.66 && m.result === "WIN" && m.actualValue === 230 && m.features.bbEvX === 1 && m.features.diagnostics.pace === 99 && s.originalPredictionSnapshot.markets[0].features.configFingerprint === "cf");
ok("no price is kept", !/odds|expectedValue|price/i.test(JSON.stringify(s)));
ok("the original snapshot hash is remembered beside the new one", s.originalPredictionSnapshot.fullHash === "h0" && /^H/.test(s.originalPredictionSnapshot.snapshotHash));
const soon = C.compact(row({ eventDateMs: now + 36e5, fastInputs: { verified: true, at: now - 5, gz: "x" } }), null, now), unchecked = C.compact(row({ eventDateMs: now + 36e5, fastInputs: { at: now - 5 } }), null, now);
ok("a small copy never carries the saved stats: it says when checked ones were read, and only while the game has not started", !s.fastInputs && !s.readyInputs && !soon.fastInputs && soon.readyInputs === now - 5 && !unchecked.fastInputs && !unchecked.readyInputs);
ok("only finished games are compacted on the phone", C.ready(row(), now) && !C.ready(row({ eventDateMs: now - 36e5 }), now) && !C.ready(row({ markets: [{ id: "m1" }] }), now) && !C.ready(s, now));
const full = row({ markets: [{ id: "m1", marketKey: "ft", line: 220.5, odds: 1.9 }, { id: "m2", result: "LOSS", actualValue: 1 }] });
const n = C.mergeInto(full, { id: "b1", compact: 1, markets: [{ id: "m1", line: 999, result: "WIN", actualValue: 230 }, { id: "m2", result: "WIN", actualValue: 5 }, { id: "zz", result: "WIN" }] });
ok("a phone can only add a missing result to the full record", n === 1 && full.markets[0].result === "WIN" && full.markets[0].line === 220.5 && full.markets[0].odds === 1.9 && full.markets[1].result === "LOSS" && full.markets.length === 2 && !!full.configSnapshot);
console.log("Small-copy tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
