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

  console.log(`\nl20-core tests: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("SUITE ERROR:", e); process.exit(1); });
