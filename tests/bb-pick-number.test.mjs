/* A graded pick keeps its score as text with Team A first; the learner reads the number of its market back from it, and only
   when that number gives the saved result again. Made-up games. */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const E = require("../shared/bb-evidence-engine.js");
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const J = JSON.stringify;
const mk = (marketKey, side, line, result, extra) => Object.assign({ marketKey, side, line, result, pick: side, projection: line, decision: "PLAY" }, extra);
const pick = (extra) => Object.assign({ pickId: "p", homeTeam: "Synth A", awayTeam: "Synth B", homeId: "10", awayId: "20", actualScore: "114 - 98", scoreOrientation: "id" }, extra);
const read = (p, m) => { const r = E.pickActual(p, m); return r ? r.why || r.value : null; };

ok("team A total is the first score", read(pick(), mk("team_a", "OVER", 108.5, "WIN")) === 114);
ok("team B total is the second score", read(pick(), mk("team_b", "UNDER", 104.5, "WIN")) === 98);
ok("first-half team totals use the half score", read(pick({ actualScore: "58 - 51" }), mk("h1_team_a", "OVER", 54.5, "WIN")) === 58 && read(pick({ actualScore: "58 - 51" }), mk("h1_team_b", "OVER", 52.5, "LOSS")) === 51);
ok("handicap is team A's margin, whichever team was picked", read(pick(), mk("handicap", "TEAM_A", -3.5, "WIN")) === 16 && read(pick(), mk("handicap", "TEAM_B", -3.5, "LOSS")) === 16 && read(pick({ actualScore: "98 - 114" }), mk("handicap", "TEAM_A", 20.5, "WIN")) === -16);
ok("a push is recognised", read(pick(), mk("handicap", "TEAM_A", -16, "PUSH")) === 16 && read(pick(), mk("team_a", "OVER", 114, "PUSH")) === 114);
ok("winner needs no line", read(pick(), mk("winner", "TEAM_A", null, "WIN")) === 16 && read(pick(), mk("winner", "TEAM_B", null, "LOSS")) === 16);
ok("without a score text the saved game score is used", read(pick({ actualScore: "Home", gameScore: { a: 114, b: 98, h1a: 58, h1b: 51 } }), mk("winner", "TEAM_A", null, "WIN")) === 16 && read(pick({ actualScore: 58, gameScore: { a: 114, b: 98, h1a: 58, h1b: 51 } }), mk("h1_team_a", "OVER", 54.5, "WIN")) === 58);
ok("a first half missing from the game score stays empty", read(pick({ actualScore: "", gameScore: { a: 114, b: 98, h1a: null, h1b: null } }), mk("h1_team_a", "OVER", 54.5, "WIN")) === null);
ok("a number that contradicts the saved result is refused", read(pick(), mk("team_a", "OVER", 108.5, "LOSS")) === "score_disagrees_with_result" && read(pick(), mk("handicap", "TEAM_A", -20.5, "WIN")) === "score_disagrees_with_result");
ok("a pick without a side cannot be checked, so it stays empty", read(pick(), mk("handicap", null, -3.5, "WIN", { pick: "?" })) === "score_disagrees_with_result");
const rev = (homeId) => pick({ homeId, snapshot: { fixtureMeta: { homeAwayReversedWarning: true, homeId: "10", awayId: "20" } } });
ok("an old reversed fixture was graded on the other team and is refused; a new one counts", read(rev("10"), mk("team_a", "OVER", 108.5, "WIN")) === "reversed_fixture" && read(rev("20"), mk("team_a", "OVER", 108.5, "WIN")) === 114);
ok("other markets, open picks and cut-off copies are left alone", read(pick(), mk("ft", "OVER", 200.5, "WIN")) === null && read(pick(), mk("team_a", "OVER", 108.5, null)) === null && read(pick({ actualScore: "[truncated]", gameScore: "[truncated]" }), mk("team_a", "OVER", 108.5, "WIN")) === null && E.pickActual(null, mk("team_a", "OVER", 1, "WIN")) === null);

/* the learner job keeps a small copy of every record: the number has to be in it */
const T0 = Date.UTC(2026, 10, 1, 18), H = 3600e3;
const rec = (id, m, p, extra) => Object.assign({ id, source: "legacy-tracker-import", league: "nba", eventId: id, eventIdVerified: true, eventIdentityVerified: true, competitionId: "46", eventDateMs: T0, capturedAtMs: T0 - 4 * H, teamAName: "Synth A " + id, teamBName: "Synth B " + id, sourceSnapshots: p ? { legacyTrackedPick: p } : {}, markets: [m] }, extra);
const R = [
  rec("g1", mk("team_a", "OVER", 108.5, "WIN", { actualValue: null }), pick()),
  rec("g2", mk("team_b", "OVER", 104.5, "WIN", { actualValue: null }), pick()),
  rec("g3", mk("team_a", "OVER", 108.5, "WIN", { actualValue: 120 }), pick()),
  rec("g4", mk("team_a", "OVER", 108.5, "WIN", { actualValue: null }), null),
  rec("g5", mk("team_a", "OVER", 108.5, "WIN", { actualValue: null, features: { legacyTrackedPick: pick() } }), null),
  rec("g6", mk("team_a", "OVER", 108.5, null, { actualValue: null }), pick()) ];
const S = R.map(E.slimBatch), one = (i) => S[i].markets[0];
ok("the small copy holds the number that was read back, and says so", one(0).actualValue === 114 && one(0).actualFrom === "saved_pick" && S[0].slimV === E.SLIM_VERSION, J(one(0)));
ok("a contradiction stays empty and says why", one(1).actualValue === null && one(1).actualValueWhy === "score_disagrees_with_result", J(one(1)));
ok("a number that was already there is never replaced", one(2).actualValue === 120 && one(2).actualFrom === undefined);
ok("nothing to read: stays empty; the second saved copy is used when the first is missing", one(3).actualValue === null && one(4).actualValue === 114);
ok("an open pick gets no number", one(5).actualValue === null && one(5).result === null);
const same = (a, b) => J(E.flatten(a)) === J(E.flatten(b));
ok("full record, small copy and the stored text of the copy give the same rows", same(R, S) && same(S, JSON.parse(J(S))) && J(E.slimBatch(S[0]).markets[0]) === J(one(0)));
const rows = E.flatten(R), row = (id) => rows.find((r) => r.eventKey === "nba|" + id);
ok("a pick with its number read back counts as settled and is not refused", row("g1").settled && row("g1").actual === 114 && row("g1").quality !== "QUARANTINED", J(row("g1").qualityReasons));
ok("one without stays refused, with the reason", !row("g2").settled && row("g2").quality === "QUARANTINED" && row("g2").qualityReasons.includes("result_without_actual_value") && row("g2").qualityReasons.includes("score_disagrees_with_result"));
const c = E.runAll(R, { nowMs: T0 + 100 * H }).coverage.totals.results;
ok("the report counts graded results, those with a number and those read back", c.graded === 5 && c.withNumber === 3 && c.readBack === 2 && c.numberRate === 0.6, J(c));

/* the learner job: a record deleted after 120 days gets its number from the tracker's own copy of the pick, and is asked for once */
const JOB = require("../tools/evidence-job.js");
const base = () => { const o = {}; [["p1", mk("team_a", "OVER", 108.5, "WIN")], ["p2", mk("handicap", "TEAM_A", -20.5, "WIN")], ["p3", mk("team_b", "UNDER", 104.5, "WIN")], ["p4", mk("team_a", "OVER", 1, null)], ["p5", mk("team_a", "OVER", 108.5, "WIN", { actualValue: 111 })]].forEach(([k, m]) => { const id = JOB.pickRecordId({ pickId: k }); o[id] = E.slimBatch(rec(id, m, null)); }); o.live = E.slimBatch(rec("live", mk("team_a", "OVER", 108.5, "WIN"), null, { source: undefined })); return o; };
const at = (o, k) => o[JOB.pickRecordId({ pickId: k })].markets[0], b1 = base(), picks = [pick({ pickId: "p1" }), pick({ pickId: "p2" }), pick({ pickId: "p5" })];
const f1 = JOB.fillFromTracker(b1, picks);
ok("only results without a number are looked up, and only for imported picks", J(f1) === J({ asked: 3, filled: 1, refused: 1, notFound: 1 }) && b1.live.markets[0].actualValue === null, J(f1));
ok("found, refused and not saved are told apart", at(b1, "p1").actualValue === 114 && at(b1, "p1").actualFrom === "tracker" && at(b1, "p2").actualValueWhy === "score_disagrees_with_result" && at(b1, "p3").actualValueWhy === "no_score_saved" && at(b1, "p5").actualValue === 111);
const again = JSON.parse(J(b1)); ok("nothing is asked twice, and the stored text equals a fresh one", JOB.numbersMissing(again).length === 0 && (() => { const b2 = base(); JOB.fillFromTracker(b2, picks); return J(b2) === J(again); })());
ok("the learner uses the number from the tracker", E.flatten(Object.values(again)).find((r) => r.actual === 114 && r.settled && r.actualFrom === "tracker") !== undefined);
ok("an old pick whose first team was not Team A is refused, a new one counts", read(pick({ windowIdentities: { sideTeamIds: { A: "20", B: "10" } } }), mk("team_a", "OVER", 108.5, "WIN")) === "reversed_fixture" && read(pick({ windowIdentities: { sideTeamIds: { A: "10", B: "20" } } }), mk("team_a", "OVER", 108.5, "WIN")) === 114);

console.log(`bb pick number tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
