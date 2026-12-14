#!/usr/bin/env node
/* Learner overhaul fixes (2026-12-14) — tests against the exact shipped code in index.html.
   BB-INPUT-REPAIR-V2:
     - a game that STARTED before the prediction but FINISHED after it never enters Last-10
     - exactly 10 eligible games = complete; fewer = PARTIAL (never padded, never "complete")
     - H1 markets use H1 period rows, never full-game scores
     - team A's stored series is compared with team A only (no either-team matching)
     - the team's real schedule (facts store) is used, not just games the app predicted
     - ambiguous team names are refused, not guessed
     - the sealed original snapshot is untouched (repairedInputs written beside it)
   BB-BRAIN-VETO-SHADOW-V1:
     - the brain veto no longer changes a live pick; it is recorded as bbBrShadowVeto
   BB-EVIDENCE-RUNNER-V1:
     - runner is research-only (never calls a live setter) and the card is wired */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const E = require(path.join(__dirname, "..", "shared", "bb-evidence-engine.js"));
const src = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

let pass = 0, fail = 0;
function t(name, cond, detail) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}
function slice(a, b) {
  const i = src.indexOf(a), j = src.indexOf(b, i + 1);
  if (i < 0 || j < 0) throw new Error("markers not found: " + a);
  return src.slice(i, j);
}

/* ------------------------------------------------------------- repair v2 */
console.log("# BB-INPUT-REPAIR-V2");
const repairSrc = slice("const BB_INPUT_REPAIR_VERSION = 2;", "function bbIRMemoryMatchFor(batch, F) {");
const store = new Map();
const ctx = {
  window: { BBEvidence: E }, console, Date, JSON, Math, Map, Set, Number, String, Array, Object, isFinite,
  localStorage: { getItem: k => store.get(k) || null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
  g_bbAL: { batches: [] }, g_trackerState: { activePicks: [], archivedPicks: [] }
};
vm.createContext(ctx);
vm.runInContext(repairSrc + "\nthis.__api = { bbIRRepairMarket, bbIRBuildFactsIndex, bbIRBuildGameIndex, BB_INPUT_REPAIR_VERSION };", ctx);
const api = ctx.__api;
t("repair version bumped to 2", api.BB_INPUT_REPAIR_VERSION === 2);

const H = 3600e3, cap = Date.UTC(2026, 9, 10, 18, 0), ko = cap + 2 * H;
function factsGame(id, t, home, away, hs, as, h1) {
  return { id, t, ut: "nba", competitionId: "NBA", h: home, a: away, c: { ft: [hs, as], h1: h1 || null } };
}
const games = [];
for (let i = 1; i <= 12; i++) games.push(factsGame("pa" + i, cap - i * 48 * H, "name:paris", "name:x" + i, 90 + i, 80, [45 + i, 40]));
for (let i = 1; i <= 9; i++) games.push(factsGame("mo" + i, cap - i * 50 * H, "name:y" + i, "name:monaco", 70, 85 + i, [35, 40 + i]));
games.push(factsGame("leak", cap - 1 * H, "name:paris", "name:z", 999, 999, [500, 500]));   /* started before, finished after */
const F = { games, teamNames: { "name:paris": "Paris Basketball", "name:monaco": "AS Monaco" } };
games.forEach(g => { [g.h, g.a].forEach(id => { if (!F.teamNames[id]) F.teamNames[id] = id.replace("name:", "") + " team"; }); });
const fx = api.bbIRBuildFactsIndex(F);
function batch(mk, extra) {
  return Object.assign({ league: "nba", teamAName: "Paris Basketball", teamBName: "AS Monaco", capturedAtMs: cap, eventDateMs: ko, eventId: "E1",
    omegaCtx: { series: { [mk]: { aS: [102, 101, 100, 99, 98], bS: [86, 87, 88, 89, 90] } } },
    markets: [{ marketKey: mk, features: { sealed: true } }] }, extra || {});
}
const idx = api.bbIRBuildGameIndex();
{
  const b = batch("ft"), m = b.markets[0], counts = {};
  const r = api.bbIRRepairMarket(b, m, idx, counts, fx);
  const ri = m.repairedInputs;
  t("ft market repaired from the facts store", r === "REPAIRED" && ri.source === "facts_store", r);
  t("leaking game (finished after the prediction) excluded", !ri.teamA.gameIds.includes("leak") && !ri.teamA.scored.includes(999));
  t("team A has exactly 10 = COMPLETE", ri.teamA.n === 10 && ri.teamA.status === "COMPLETE");
  t("team B has 9 = PARTIAL, never padded", ri.teamB.n === 9 && ri.teamB.status === "PARTIAL");
  t("record not labelled complete with a 9-game side", ri.complete === false && ri.quality === "PARTIAL");
  t("team A newest-first scores", ri.teamA.scored[0] === 91 && ri.teamA.scored[9] === 100, ri.teamA.scored);
  t("team-correct comparison: A vs A, B vs B", ri.storedComparison && ri.storedComparison.teamADelta != null && ri.storedComparison.teamBDelta != null);
  t("sealed original features untouched", m.features && m.features.sealed === true && !("repairedInputs" in m.features));
  t("availability rule documented on the record", /3\.5h/.test(ri.availabilityRule));
  t("second run is idempotent (ALREADY)", api.bbIRRepairMarket(b, m, idx, counts, fx) === "ALREADY");
}
{
  const b = batch("h1"), m = b.markets[0];
  api.bbIRRepairMarket(b, m, idx, {}, fx);
  const ri = m.repairedInputs;
  t("h1 market uses H1 period rows", ri.period === "h1" && ri.teamA.scored[0] === 46 && ri.teamA.allowed[0] === 40, ri.teamA.scored);
}
{
  const b = batch("h1"), m = b.markets[0], counts = {};
  const r = api.bbIRRepairMarket(b, m, idx, counts, { games: [], byName: new Map() });
  t("h1 without facts history refuses (no FT substitution)", r === "PERIOD_UNAVAILABLE" && !m.repairedInputs, r);
}
{
  const F2 = { games: games.concat([factsGame("dup1", cap - 300 * H, "name:paris2", "name:q", 1, 2)]), teamNames: Object.assign({}, F.teamNames, { "name:paris2": "Paris Basketball" }) };
  const b = batch("ft"), m = b.markets[0], counts = {};
  const r = api.bbIRRepairMarket(b, m, idx, counts, api.bbIRBuildFactsIndex(F2));
  t("ambiguous team identity refused, not guessed", r === "AMBIGUOUS_TEAM_IDENTITY" && !m.repairedInputs, r);
}
{
  const b = batch("ft", { capturedAtMs: ko + 1 }), m = b.markets[0];
  t("post-start capture skipped", api.bbIRRepairMarket(b, m, idx, {}, fx) === "SKIP_TIMING");
}
{
  /* ledger fallback uses the same final-availability rule */
  const fb = slice("function bbIRRecomputeTeamForm(", "function bbIRHarvestStoredSeries(");
  const c2 = Object.assign({}, ctx); vm.createContext(c2);
  vm.runInContext("const BB_INPUT_REPAIR_COMPLETION_BOUND_MS = 3.5 * 3600 * 1000;\n" + fb + "\nthis.__f = bbIRRecomputeTeamForm;", c2);
  const list = [{ ts: cap - 1 * H, scored: 1, allowed: 1, eventId: "late" }, { ts: cap - 4 * H, scored: 2, allowed: 2, eventId: "ok" }];
  const idx2 = new Map([["k", list]]);
  const res = c2.__f(idx2, "k", cap, null, 10);
  t("ledger fallback excludes a game still in progress at the cutoff", res.n === 1 && res.games[0].eventId === "ok", res);
}

/* ------------------------------------------------------------- brain veto shadow */
console.log("# BB-BRAIN-VETO-SHADOW-V1");
{
  const sh = slice("const BB_BRAIN_VETO_MODE = \"SHADOW\";", "function bbALApplyProjectionCorrections(picks, league, meta) {");
  const c3 = { console, Object, Array, String };
  vm.createContext(c3);
  vm.runInContext("function bbBrApply(picks){picks.forEach(p=>{p.pick='NO PLAY';p.displayPick='NO PLAY';p.noPlay=true;p.bbBrainVeto='validated trap Team|paris|ft|OVER';});}\n" + sh + "\nthis.__s = bbBrShadowEvaluate; this.__mode = BB_BRAIN_VETO_MODE;", c3);
  const picks = [{ marketKey: "ft", pick: "OVER 160.5", displayPick: "OVER 160.5", confidence: "A" }];
  c3.__s(picks, "nba", {});
  t("mode is SHADOW", c3.__mode === "SHADOW");
  t("live pick unchanged by the veto", picks[0].pick === "OVER 160.5" && picks[0].displayPick === "OVER 160.5" && !picks[0].noPlay && picks[0].confidence === "A");
  t("veto recorded as shadow evidence", picks[0].bbBrShadowVeto === "validated trap Team|paris|ft|OVER" && picks[0].bbBrShadowMode === "SHADOW");
  t("call site uses the shadow evaluator", /bbALApplyProjectionCorrectionsCore\(picks, league, meta\);\ntry \{\nbbBrShadowEvaluate\(picks, league, meta\);/.test(src));
  t("shadow veto captured with the prediction", /"bbBrShadowVeto", "bbBrShadowMode" \]/.test(src));
}

/* ------------------------------------------------------------- runner */
console.log("# BB-EVIDENCE-RUNNER-V1");
{
  const runner = slice("/* === BB-EVIDENCE-RUNNER-V1 BEGIN === */", "/* === BB-EVIDENCE-RUNNER-V1 END === */");
  t("runner never calls a live setter", !/setTunableParam|promoteConfigToLock|g_tunableParamLeagueOverrides\s*\[|thresholdMultipliers\s*=|applyChampion/.test(runner));
  t("runner runs off the main thread when possible", /new Worker\(/.test(runner));
  t("runner reads the server report", /\/evidence\/v1\/report/.test(runner));
  t("runner wraps renderConfigsPanel to show the card", /window\.renderConfigsPanel = function/.test(runner) && /bbEvidenceHost/.test(runner));
  t("engine inline block precedes the runner", src.indexOf('<script id="bb-evidence-engine-v1">') < src.indexOf('<script id="bb-evidence-runner-v1">'));
}

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
