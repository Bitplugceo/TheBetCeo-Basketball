/* LOCKED NOTES of the second round: LOCKED #1522 (issue 825) */
/* The page itself: a pick is graded by the tracker, imported into the learner and must carry the number of its market, whether
   Team A plays at home or away; records saved without it get it back from the saved score. Made-up games; network aborted. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForFunction(() => window.__bbALSettleParts && window.__bbALState && window.BBEvidence && typeof settleTrackedPickFromCompetition === "function", null, { timeout: 30000 });
await page.waitForTimeout(500);
const R = await page.evaluate(() => {
  const st = window.__bbALState, H = 3600000, now = Date.now(), out = { direct: {}, away: {}, back: {} };
  /* home 114 (58 at half-time), away 98 (51) */
  const game = { id: "9100", date: new Date(now - 5 * H).toISOString(), status: { type: { completed: true, state: "post", name: "STATUS_FINAL" }, period: 4 }, competitors: [
    { homeAway: "home", id: "10", team: { id: "10", displayName: "Synth Home" }, score: "114", linescores: [28, 30, 27, 29].map((value) => ({ value })) },
    { homeAway: "away", id: "20", team: { id: "20", displayName: "Synth Away" }, score: "98", linescores: [25, 26, 24, 23].map((value) => ({ value })) }] };
  /* a finished pick the way the learner keeps it, with the number the engine works out for it */
  const keep = (p) => { const mk = p.marketKey, side = mk === "handicap" ? "TEAM_A" : String(p.side).toUpperCase(), result = String(p.resultStatus).toUpperCase(), s = window.BBEvidence.pickActual(p, { marketKey: mk, side, pick: p.predictionText, line: p.line, result });
    st.batches.push({ id: "T-" + p.pickId, source: "legacy-tracker-import", eventId: p.eventId, league: p.league, homeTeam: p.homeTeam, awayTeam: p.awayTeam, teamAName: p.homeTeam, teamBName: p.awayTeam, fixtureMeta: { importedLegacy: true, originalPickId: p.pickId }, sourceSnapshots: { legacyTrackedPick: p }, settledMarketCount: 1, markets: [{ id: p.pickId + "|" + mk, marketKey: mk, side, pick: p.predictionText, line: p.line, result, actualValue: s ? s.value : null, actualValueWhy: s && s.why || null, features: { legacyTrackedPick: p } }] }); };
  const M = [["team_a", 108.5], ["team_b", 104.5], ["h1_team_a", 54.5], ["h1_team_b", 52.5], ["handicap", -3.5]];
  const run = (into, tag, awayFirst) => M.forEach(([mk, line]) => {
    const A = awayFirst ? { homeTeam: "Synth Away", homeId: "20", awayTeam: "Synth Home", awayId: "10" } : { homeTeam: "Synth Home", homeId: "10", awayTeam: "Synth Away", awayId: "20" };
    const p = Object.assign({ pickId: tag + mk, eventId: "9100", league: "nba", marketKey: mk, side: mk === "handicap" ? "home" : "over", line, lineAtPick: line, predictionText: mk === "handicap" ? "TEAM A" : "OVER " + line, projection: line + 4, eventDate: game.date, createdAt: new Date(now - 9 * H).toISOString() }, A);
    p.resultStatus = settleTrackedPickFromCompetition(p, game, false);
    keep(p);
    const b = st.batches.find((x) => x.fixtureMeta && x.fixtureMeta.originalPickId === tag + mk), m = b && b.markets[0];
    into[mk] = m ? [m.result, m.actualValue] : null;
  });
  run(out.direct, "d-", false); run(out.away, "a-", true);
  /* a wrong saved result must not get a number */
  const bad = { pickId: "bad", eventId: "9101", league: "nba", homeTeam: "Synth Home", awayTeam: "Synth Away", homeId: "10", awayId: "20", marketKey: "team_a", side: "over", line: 108.5, predictionText: "OVER 108.5", resultStatus: "loss", actualScore: "114 - 98", scoreOrientation: "id", eventDate: game.date, createdAt: new Date(now - 9 * H).toISOString() };
  keep(bad); const bb = st.batches.find((x) => x.fixtureMeta && x.fixtureMeta.originalPickId === "bad").markets[0]; out.bad = [bb.result, bb.actualValue, bb.actualValueWhy];
  /* records saved before the fix: once with their own copy of the pick, once as the small copy a phone keeps */
  const old = st.batches.find((x) => x.fixtureMeta && x.fixtureMeta.originalPickId === "d-team_b"); old.markets[0].actualValue = null;
  const small = st.batches.find((x) => x.fixtureMeta && x.fixtureMeta.originalPickId === "d-handicap"); small.markets[0].actualValue = null; delete small.sourceSnapshots; delete small.markets[0].features; small.compact = 1;
  AppState.tracker.state.archivedPicks = [{ pickId: "d-handicap", homeId: "10", awayId: "20", actualScore: "114 - 98", scoreOrientation: "id" }];
  /* an old second half that was saved with overtime, and every way out of the page counted meanwhile */
  const h2 = { id: "R174-h2", source: "x", markets: [{ marketKey: "h2", overtimePlayed: true, actualValueRegulation: 90, actualValue: 100, result: "WIN", side: "OVER", line: 95 }] }; st.batches.push(h2); let net = 0; const F0 = window.fetch, X0 = XMLHttpRequest.prototype.open, B0 = navigator.sendBeacon;
  window.fetch = () => { net++; return Promise.reject(new Error("no")); }; XMLHttpRequest.prototype.open = function () { net++; throw new Error("no"); }; navigator.sendBeacon = () => { net++; return false; };
  out.fixed = window.bbBrain && window.bbBrain.repair ? window.bbBrain.repair() : "no repair"; out.net = net; out.h2 = h2.markets[0].actualValue; window.fetch = F0; XMLHttpRequest.prototype.open = X0; navigator.sendBeacon = B0;
  out.again = window.bbBrain && window.bbBrain.repair ? window.bbBrain.repair() : null;
  out.back = { full: old.markets[0].actualValue, small: small.markets[0].actualValue };
  return out;
});
const J = JSON.stringify(R);
ok("reading old scores back sends nothing, and the second half is without overtime", R.net === 0 && R.h2 === 90, [R.net, R.h2]);
ok("Team A at home: every market has its number", J.includes('"direct":{"team_a":["WIN",114],"team_b":["LOSS",98],"h1_team_a":["WIN",58],"h1_team_b":["LOSS",51],"handicap":["WIN",16]}'), J);
ok("Team A away: the numbers follow the team, not the venue", J.includes('"away":{"team_a":["LOSS",98],"team_b":["WIN",114],"h1_team_a":["LOSS",51],"h1_team_b":["WIN",58],"handicap":["LOSS",-16]}'), J);
ok("a saved result that contradicts its own score gets no number", JSON.stringify(R.bad) === '["LOSS",null,"score_disagrees_with_result"]', J);
ok("old records get their number back, also the small copy on a phone, and only once", R.fixed === 3 && R.again === 0 && R.back.full === 98 && R.back.small === 16, J);
ok("no page errors", errors.length === 0, errors.join(" | "));
await browser.close();
console.log(`bb page pick number tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
