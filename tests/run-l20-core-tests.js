#!/usr/bin/env node
/* BB-L20-CORE tests (GODFATHER Phase 5 / strict L20 Step 4 core repair).
   Verifies the shipped calculation core consumes the Last-20 window:
     - bbBuildMultiHorizonProfile consumes up to 20 values (required: 20), newest-first,
       no recency weights, no trimming; last5 is a diagnostic-only 5-view.
     - No hidden slice(0, 5) remains on the P3 mean / stdDev / weighted-window path.
     - Horizon blend stubs no longer report LAST5_ONLY_POLICY.
     - bbLastWindowMode reports last20_equal_per_game.
   Executes the actual shipped functions extracted from index.html. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

let pass = 0, fail = 0;
function t(name, cond, detail) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}

/* Extract a top-level function source by name using brace matching. */
function extractFn(name) {
  const marker = "function " + name + "(";
  const start = html.indexOf(marker);
  if (start === -1) return null;
  let i = html.indexOf("{", start), depth = 0, inStr = null;
  for (; i < html.length; i++) {
    const c = html[i], prev = html[i - 1];
    if (inStr) { if (c === inStr && prev !== "\\") inStr = null; continue; }
    if (c === "\"" || c === "'" || c === "`") { inStr = c; continue; }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) return html.slice(start, i + 1); }
  }
  return null;
}

const helpers = ["bbStrictFinite", "bbParseEventTimeMs", "bbP3EstimateEffectiveSampleSize", "bbArithmeticMean", "cleanSeries"]
  .map(n => extractFn(n)).filter(Boolean).join("\n");
const core = ["bbBuildMultiHorizonProfile", "bbP3LegacyEqualWeightAverage", "stdDev", "bbWeightedWindow", "bbCombineRecentWindows", "bbLastWindowMode", "bbP3HorizonBlendMean", "bbP3HorizonProjectionMeanLabel", "bbP3HorizonRating", "bbGetVerifiedSeasonTeamStats", "bbP3ResolveHorizonBlendPolicy"]
  .map(n => extractFn(n)).filter(Boolean).join("\n");
t("core functions extracted from shipped source", core.includes("function bbBuildMultiHorizonProfile(") && core.includes("function bbP3LegacyEqualWeightAverage(") && core.includes("function stdDev("));

const sandbox = {
  console, Date, JSON, Math, Number, Object, Array, String, RegExp, isNaN, parseFloat, parseInt,
  window: {},
  getTunableParam: () => null,
  engineDebug: () => {},
  isFetchedAuthoritative: () => false,
  bbResolveRecencyWeights: () => null,
  bbRecencyWeightedMean: null,
  bbScheduleStrengthGameWeights: () => null,
  getStashedSeriesDates: () => null,
  AppState: undefined,
  bbP3RowsForSeries: () => []
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(helpers + "\n" + core, sandbox);

(async () => {
  const p6 = sandbox.bbBuildMultiHorizonProfile([1000, 1, 1, 1, 1, 999]);
  t("profile window consumes 6 values, required is 20", p6.window.n === 6 && p6.window.required === 20 && Math.abs(p6.window.mean - 2003 / 6) < 1e-9);
  t("profile last5 is a diagnostic-only 5-view", p6.last5 && p6.last5.diagnosticOnly === true && p6.last5.n === 5 && p6.last5.values.join(",") === "1000,1,1,1,1");
  const twenty = Array.from({ length: 20 }, (_, i) => 100 - i);
  const p20 = sandbox.bbBuildMultiHorizonProfile(twenty);
  t("profile window takes exactly 20 of 20", p20.window.n === 20 && p20.window.status === "AVAILABLE" && p20.window.mean === 90.5);
  const p22 = sandbox.bbBuildMultiHorizonProfile([2000].concat(twenty));
  t("profile window caps at 20 newest, never claims more", p22.window.n === 20 && p22.window.values[0] === 2000 && p22.window.values.length === 20);
  t("profile PARTIAL when fewer than 20 verified values", sandbox.bbBuildMultiHorizonProfile([1, 2, 3]).window.status === "PARTIAL");

  const sd = sandbox.stdDev([10, 10, 10, 10, 10, 40]);
  t("stdDev uses the 20-game window (6th value included)", Math.abs(sd - 12.24744871391589) < 1e-9);
  t("stdDev ignores nothing beyond five", sandbox.stdDev([1, 1, 1, 1, 1]) === 0);

  const objs = (a) => a.map(v => ({ value: v }));
  t("bbWeightedWindow consumes up to maxN (20 default)", sandbox.bbWeightedWindow(objs([1, 2, 3, 4, 5, 6]), null, 1, 20) === 3.5 && sandbox.bbWeightedWindow(objs([1, 2, 3, 4, 5, 6]), null, 1, 5) === 3);
  t("bbCombineRecentWindows uses the 20 window", sandbox.bbCombineRecentWindows(objs([2, 2, 2, 2, 2, 12]), null, "nba", "ft") === 22 / 6);
  t("bbLastWindowMode reports last20_equal_per_game", sandbox.bbLastWindowMode("nba", "ft") === "last20_equal_per_game");
  t("horizon blend stub no longer reports LAST5_ONLY_POLICY", sandbox.bbP3HorizonBlendMean([], "A", "ft", {}, null).reason === "SINGLE_WINDOW_L20_POLICY");
  t("horizon rating stub no longer reports LAST5_ONLY_POLICY", sandbox.bbP3HorizonRating(null, null, null, null, null, null, null, "A", 5).reason === "SINGLE_WINDOW_L20_POLICY");
  t("mean label describes the Last-20 window", /Last-20 window/.test(sandbox.bbP3HorizonProjectionMeanLabel({}, "A", "ft", "x")));

  /* structural: no hidden five-game caps remain on the P3 calculation path in the shipped source */
  const profileSrc = extractFn("bbBuildMultiHorizonProfile");
  const legacySrc = extractFn("bbP3LegacyEqualWeightAverage");
  const stdSrc = extractFn("stdDev");
  t("no main-path slice(0, 5) cap inside bbBuildMultiHorizonProfile (window is 20; only the diagnostic last5 view slices 5)", /clean = clean\.slice\(0, 20\);/.test(profileSrc) && !/clean = clean\.slice\(0, 5\)/.test(profileSrc) && /valuesW\.slice\(0, 5\)/.test(profileSrc));
  t("no slice(0, 5) cap inside bbP3LegacyEqualWeightAverage", !/slice\(0,\s*5\)/.test(legacySrc));
  t("no slice(0, 5) cap inside stdDev", !/slice\(0,\s*5\)/.test(stdSrc));
  t("bbBuildMultiHorizonProfile required is 20", /required: 20/.test(profileSrc));
  t("LAST5_ONLY_POLICY is gone from the shipped file", !html.includes("LAST5_ONLY_POLICY"));


  /* ---- GODFATHER Part F3: L20 completeness gate executes shipped code with a DOM stub ---- */
  const gateSrc = extractFn("bbApplyL20CompletenessGate");
  t("F3 gate function present in shipped source", !!gateSrc && gateSrc.includes("INCOMPLETE VERIFIED L20"));
  if (gateSrc) {
    const forceSrc = extractFn("forcePickNoPlayWithNote");
    const mkDoc = (fields) => ({
      getElementById: (id) => (Object.prototype.hasOwnProperty.call(fields, id) ? { value: fields[id], readOnly: false } : null)
    });
    /* the gate now also verifies the provider-written verified state; the harness
       supplies a valid one (as a real browser would have after a Fetch Stats run) so
       the F3 cases isolate the comma-count behaviour. Verified-state cases live in
       tests/run-godfather-e2e-tests.js. */
    const verifiedFixture = {
      at: Date.now(),
      A: { ids: Array.from({ length: 20 }, (_, i) => "a" + i), status: "CURRENT_SEASON_ONLY", seasonId: "2026", competitionIds: ["comp"], ftCount: 20, h1Count: 20, qCount: 20, storeOk: true, storeSize: 20 },
      B: { ids: Array.from({ length: 20 }, (_, i) => "b" + i), status: "CURRENT_SEASON_ONLY", seasonId: "2026", competitionIds: ["comp"], ftCount: 20, h1Count: 20, qCount: 20, storeOk: true, storeSize: 20 }
    };
    const runGate = (fields, picks) => {
      const vm2 = require("vm");
      /* real-page shape: the eight quarter inputs exist even when hidden and empty */
      const pageFields = Object.assign({
        aQ1Scored: "", aQ1Allowed: "", aQ2Scored: "", aQ2Allowed: "", aQ3Scored: "", aQ3Allowed: "", aQ4Scored: "", aQ4Allowed: "",
        bQ1Scored: "", bQ1Allowed: "", bQ2Scored: "", bQ2Allowed: "", bQ3Scored: "", bQ3Allowed: "", bQ4Scored: "", bQ4Allowed: ""
      }, fields);
      const ctx = { console, Date, JSON, Math, Number, Object, Array, String, Set, parseFloat, isNaN, document: mkDoc(pageFields), window: { __bbL20Verified: verifiedFixture } };
      ctx.getLeagueRegulationPeriods = (lk) => ({ two_period_league: 2, four_period_league: 4, unknown_format_league: null })[String(lk)] || null;
      vm2.createContext(ctx);
      if (forceSrc) vm2.runInContext(forceSrc, ctx);
      else { ctx.forcePickNoPlayWithNote = (p, n) => { p.pick = "NO PLAY"; p.noPlayReason = n; }; }
      vm2.runInContext(gateSrc, ctx);
      return vm2.runInContext("bbApplyL20CompletenessGate(" + JSON.stringify(picks) + ")", ctx);
    };
    const okFields = { teamAName: "Bulls", teamBName: "Magic", aFTScored: "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20", aFTAllowed: "2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2", a1HScored: "1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", a1HAllowed: "1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", a2HScored: "1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", a2HAllowed: "1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", bFTScored: "3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3", bFTAllowed: "4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4", b1HScored: "1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", b1HAllowed: "1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", b2HScored: "1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", b2HAllowed: "1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", leagueSelect: "four_period_league" };
    const q20 = "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20";
    ["a", "b"].forEach(p => ["Q1Scored", "Q1Allowed", "Q2Scored", "Q2Allowed", "Q3Scored", "Q3Allowed", "Q4Scored", "Q4Allowed"].forEach(q => { okFields[p + q] = q20; }));
    const complete = runGate(okFields, [{ pick: "OVER 220.5", marketKey: "ft" }]);
    t("F3 complete 20/20 windows do not block", complete[0].pick === "OVER 220.5");
    const five = Object.assign({}, okFields, { bFTScored: "5,4,3,2,1" });
    const blocked = runGate(five, [{ pick: "OVER 220.5", marketKey: "ft", confidence: "B" }]);
    t("F3 five values never pass as L20 \u2014 pick forced NO PLAY with exact note", blocked[0].pick === "NO PLAY" && /INCOMPLETE VERIFIED L20/.test(blocked[0].noPlayReason) && /Magic FTScored \(5\/20\)/.test(blocked[0].noPlayReason) && blocked[0].confidence === null);
    const partial = Object.assign({}, okFields, { a1HAllowed: "1,1,1,1,1,1,1,1,1,1,1,1,1,1" });
    const blocked2 = runGate(partial, [{ pick: "UNDER 108.5", marketKey: "h1" }]);
    t("F3 fourteen values cannot display as complete \u2014 blocked with 14/20 note", blocked2[0].pick === "NO PLAY" && /Bulls 1HAllowed \(14\/20\)/.test(blocked2[0].noPlayReason));
    const quarterMissing = Object.assign({}, okFields, { aQ1Scored: "1,2,3" });
    const blocked3 = runGate(quarterMissing, [{ pick: "OVER 55.5", marketKey: "q1" }]);
    t("F3 existing quarter input below 20 blocks quarter markets", blocked3[0].pick === "NO PLAY" && /Bulls Q1Scored \(3\/20\)/.test(blocked3[0].noPlayReason));
    const t2 = runGate(okFields, [{ pick: "OVER 220.5", marketKey: "ft" }, { pick: "NO PLAY", marketKey: "q2" }]);
    t("F3 already-NO-PLAY picks are untouched by the gate", t2[1].pick === "NO PLAY" && t2[0].pick === "OVER 220.5");
    /* two-period league: the hidden empty quarter inputs must NOT block; FT/1H/2H remain required */
    const twoPeriod = Object.assign({}, okFields, { leagueSelect: "two_period_league" });
    ["a", "b"].forEach(p => ["Q1Scored", "Q1Allowed", "Q2Scored", "Q2Allowed", "Q3Scored", "Q3Allowed", "Q4Scored", "Q4Allowed"].forEach(q => { twoPeriod[p + q] = ""; }));
    const twoFt = runGate(twoPeriod, [{ pick: "OVER 220.5", marketKey: "ft" }]);
    t("F3 two-period league: empty hidden quarter inputs do not block an FT prediction", twoFt[0].pick === "OVER 220.5");
    const twoH1 = runGate(twoPeriod, [{ pick: "UNDER 108.5", marketKey: "h1" }]);
    t("F3 two-period league: H1 prediction survives when required histories are verified", twoH1[0].pick === "UNDER 108.5");
    const unknownFormat = runGate(Object.assign({}, okFields, { leagueSelect: "unknown_format_league" }), [{ pick: "OVER 220.5", marketKey: "ft" }]);
    t("F3 unknown period format fails closed", unknownFormat[0].pick === "NO PLAY" && /period format unknown/.test(unknownFormat[0].noPlayReason || ""));
  }

  console.log(`\nl20-core tests: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("SUITE ERROR:", e); process.exit(1); });
