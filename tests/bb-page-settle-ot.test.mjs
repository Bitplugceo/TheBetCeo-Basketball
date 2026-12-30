/* BB-SETTLE-OT-V1: a game that went to overtime is settled for the learner on the final score, overtime included
   (SportyBet's 225 / 227 / 228 / 223 / 219 lines include overtime, as the tracker already settles them); the
   regulation value is kept beside it. A game without overtime and a market marked regulation-only are unchanged.
   Synthetic scores only; every network request is aborted. Run: node tests/bb-page-settle-ot.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(3000);
const R = await page.evaluate(() => {
  const comp = (h, a) => ({ status: { type: { completed: true, state: "post" } }, competitors: [
    { homeAway: "home", id: "10", team: { id: "10", displayName: "Synth Home" }, score: String(h.reduce((x, y) => x + y, 0)), linescores: h.map((v) => ({ value: v })) },
    { homeAway: "away", id: "20", team: { id: "20", displayName: "Synth Away" }, score: String(a.reduce((x, y) => x + y, 0)), linescores: a.map((v) => ({ value: v })) }] });
  const batch = { league: "acb", roleA: "home", teamAName: "Synth Home", teamBName: "Synth Away", teamAId: "10", teamBId: "20", homeTeam: "Synth Home", awayTeam: "Synth Away" };
  const ot = comp([20, 20, 20, 20, 9], [22, 18, 20, 20, 5]); /* 80-80 after regulation, 89-85 after overtime */
  const reg = comp([20, 20, 20, 25], [22, 18, 20, 20]);
  const P = window.__bbALSettleParts, bbALCompetitionScores = P.scores, bbALActualForMarket = P.actual;
  const sOT = bbALCompetitionScores(batch, ot), sReg = bbALCompetitionScores(batch, reg);
  const m = (mk, scope) => ({ marketKey: mk, marketSettlementScope: scope });
  const out = { otObserved: sOT && sOT.overtimeObserved, regVerified: sOT && sOT.regulationVerified };
  const ftU = m("ft", "unknown"); out.ftUnknown = bbALActualForMarket(ftU, sOT, ot); out.ftUnknownReg = ftU.actualValueRegulation; out.ftUnknownBy = ftU.scopeResolvedBy;
  const ftN = m("ft", undefined); out.ftNone = bbALActualForMarket(ftN, sOT, ot);
  const ta = m("team_a", "unknown"); out.teamA = bbALActualForMarket(ta, sOT, ot); out.teamAReg = ta.actualValueRegulation;
  const tb = m("team_b", ""); out.teamB = bbALActualForMarket(tb, sOT, ot);
  const hc = m("handicap", "unknown"); out.hcap = bbALActualForMarket(hc, sOT, ot); out.hcapReg = hc.actualValueRegulation;
  out.ftRegOnly = bbALActualForMarket(m("ft", "regulation_only"), sOT, ot);
  out.ftInclOt = bbALActualForMarket(m("ft", "overtime_included"), sOT, ot);
  out.h1 = bbALActualForMarket(m("h1", "unknown"), sOT, ot);
  out.h2 = bbALActualForMarket(m("h2", "unknown"), sOT, ot); out.q4 = bbALActualForMarket(m("q4", "unknown"), sOT, ot); out.teamBReg = tb.actualValueRegulation;
  { const two = comp([20, 20, 20, 20, 5, 7], [22, 18, 20, 20, 5, 3]), s2 = bbALCompetitionScores(batch, two); out.two = ["ft", "h2", "q4"].map((k) => bbALActualForMarket(m(k, "unknown"), s2, two)); }
  const noOt = m("ft", "unknown"); out.ftNoOt = bbALActualForMarket(noOt, sReg, reg); out.ftNoOtBy = noOt.scopeResolvedBy;
  out.weird = bbALActualForMarket(m("ft", "something_else"), sOT, ot);
  return out;
});
ok("overtime is seen in the synthetic final", R.otObserved === true && R.regVerified === true, JSON.stringify(R));
ok("FT total, scope unknown, overtime game: final score incl. overtime (174)", R.ftUnknown === 174 && R.ftUnknownBy === "sportybet_incl_overtime", JSON.stringify(R));
ok("the regulation total is kept beside it (160)", R.ftUnknownReg === 160, JSON.stringify(R));
ok("FT total with no scope stored settles the same way", R.ftNone === 174, JSON.stringify(R));
ok("team totals incl. overtime (89 / 85), regulation kept (80)", R.teamA === 89 && R.teamB === 85 && R.teamAReg === 80, JSON.stringify(R));
ok("handicap margin incl. overtime (+4), regulation margin kept (0)", R.hcap === 4 && R.hcapReg === 0, JSON.stringify(R));
ok("a market marked regulation-only still uses regulation (160)", R.ftRegOnly === 160, JSON.stringify(R));
ok("a market marked overtime-included uses the final (174)", R.ftInclOt === 174, JSON.stringify(R));
ok("the second half (80), the last quarter (40) and team B (80) are without overtime, also after two of them", R.h2 === 80 && R.q4 === 40 && R.teamBReg === 80 && JSON.stringify(R.two) === "[180,80,40]", JSON.stringify(R));
ok("1st half is unaffected (80)", R.h1 === 80, JSON.stringify(R));
ok("no overtime: regulation total as before (165)", R.ftNoOt === 165 && R.ftNoOtBy === "no_ot_verified", JSON.stringify(R));
ok("an unrecognised scope is still refused", R.weird === null, JSON.stringify(R));
/* found on 30 Dec 2026 (owner's alert: settle refused, missing_or_misaligned_final_period_scores): the page of a finished game had the score but no quarters, and no other source was asked. The numbers are those of the real game */
const S = await page.evaluate(async () => {
  const Q = { ft: { home: 84, away: 84 }, ot: { home: 89, away: 97 }, p1: { home: 24, away: 19 }, p2: { home: 21, away: 20 }, p3: { home: 20, away: 18 }, p4: { home: 19, away: 27 } }, T = { home: { uid: 1, name: "Synth Home" }, away: { uid: 2, name: "Synth Away" } }, real = srGet;
  const info = (o) => ({ match: Object.assign({ _id: 700, _seasonid: 9, numberofperiods: 4, matchstatus: "result", status: { _id: 110, name: "AET" }, result: { home: 89, away: 97 }, periods: null, teams: T }, o) }), asked = [];
  const run = async (o, card, season) => { asked.length = 0; srGet = async (p) => { asked.push(p.split("/")[0]); if (/^match_info/.test(p)) return info(o); if (/^stats_match_get/.test(p)) { if (!card) throw new Error("down"); return card; } return { matches: season || [] }; }; const c = await fetchSportradarCompetitionForEvent("denmark_bliga", "700"); const pick = { eventId: "700", league: "denmark_bliga", marketKey: "q2", side: "UNDER", pick: "UNDER 44.5", predictionText: "UNDER 44.5", line: 44.5, lineAtPick: 44.5, homeTeam: "Synth Home", awayTeam: "Synth Away", eventDate: new Date(Date.now() - 864e5).toISOString() }; return { r: settleTrackedPickFromCompetition(pick, c, true), gate: bbSettleGate(pick, c, true).reason || "", n: c.competitors[0].linescores.length, asked: asked.join() }; };
  const card = { _id: 700, result: { home: 89, away: 97 }, periods: Q }, out = {};
  out.card = await run({}, card); out.season = await run({}, null, [{ _id: 700, result: { home: 89, away: 97 }, periods: Q }]); out.other = await run({}, Object.assign({}, card, { result: { home: 80, away: 97 } })); out.has = await run({ periods: Q }, card); out.live = await run({ matchstatus: "live", status: { _id: 14, name: "2nd quarter" } }, card);
  out.word = getDebugSeverity("[x] waiting for the quarter scores of the source (stays pending) | {}"); srGet = real; return out;
});
ok("a finished game without quarters: they are read from its match card, and the second quarter is settled", S.card.r === "win" && S.card.n === 5, JSON.stringify(S));
ok("else from the list of its season", S.season.r === "win", JSON.stringify(S));
ok("quarters of another score are not taken", S.other.r === "pending" && /missing_or_misaligned/.test(S.other.gate), JSON.stringify(S));
ok("a game that has its quarters, and one that still runs, asks nothing more", S.has.r === "win" && S.has.asked === "match_info" && S.live.asked === "match_info", JSON.stringify(S));
ok("quarters that are not there yet are no fault", S.word !== "error", JSON.stringify(S));
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
