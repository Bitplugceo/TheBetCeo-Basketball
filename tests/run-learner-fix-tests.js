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
const repairSrc = slice("const BB_INPUT_REPAIR_VERSION = 3;", "function bbIRMemoryMatchFor(batch, F) {");
const store = new Map();
const ctx = {
  window: { BBEvidence: E }, console, Date, JSON, Math, Map, Set, Number, String, Array, Object, isFinite,
  localStorage: { getItem: k => store.get(k) || null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
  g_bbAL: { batches: [] }, g_trackerState: { activePicks: [], archivedPicks: [] }
};
vm.createContext(ctx);
vm.runInContext(repairSrc + "\nthis.__api = { bbIRRepairMarket, bbIRBuildFactsIndex, bbIRBuildGameIndex, BB_INPUT_REPAIR_VERSION };", ctx);
const api = ctx.__api;
t("repair version bumped to 3 (redoes repairs cut with times in seconds)", api.BB_INPUT_REPAIR_VERSION === 3);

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
  t("call site uses the shadow evaluator", /bbALApplyProjectionCorrectionsCore\(picks, league, meta\);\ntry \{\nif \(window\.bbEvPromotions[^\n]*\n\} catch \(_evPostErr\) \{\}\ntry \{\nbbBrShadowEvaluate\(picks, league, meta\);/.test(src));
  t("shadow veto captured with the prediction", /"bbBrShadowVeto", "bbBrShadowMode", "bbEvLiveCfg", "bbEvArm", "bbEvCorrection", "bbEvThreshold" \]/.test(src));
}

/* ------------------------------------------------------------- forecast-only NO PLAY rows */
console.log("# BB-FORECAST-ONLY-V1");
{
  const m = src.match(/function bbALRowHasNoLine\(m\) \{[\s\S]*?\n\}\n/);
  t("purge predicate found", !!m);
  if (m) {
    const f = new Function(m[0] + "\nreturn bbALRowHasNoLine;")();
    t("line-less NO PLAY with a projection is kept (not purged)", f({ line: null, pick: "NO PLAY", projection: 161.4 }) === false);
    t("line-less forecastOnly row is kept", f({ line: null, pick: "NO PLAY", forecastOnly: true }) === false);
    t("line-less NO PLAY without projection is still purged", f({ line: null, pick: "NO PLAY", projection: null }) === true);
    t("rows with a line are never purged", f({ line: 160.5, pick: "NO PLAY" }) === false);
  }
  t("capture keeps projection-bearing line-less NO PLAY rows", /\.filter\(m => !\(m\.line == null && m\.decision === "NO PLAY" && m\.projection == null\)\)/.test(src));
  t("capture marks them forecastOnly", /forecastOnly: line == null && \(pick\.toUpperCase\(\) === "NO PLAY"/.test(src));
  t("settlement records line-less rows as OBSERVED, never WIN/LOSS", /m\.result = res \|\| "OBSERVED";/.test(src));
}

/* ------------------------------------------------------------- live promotion applier */
console.log("# BB-EVIDENCE-PROMOTION-APPLY-V1");
{
  const engineSrc = fs.readFileSync(path.join(__dirname, "..", "shared", "bb-evidence-engine.js"), "utf8");
  const applier = slice("/* === BB-EVIDENCE-PROMOTION-APPLY-V1 BEGIN === */", "/* === BB-EVIDENCE-PROMOTION-APPLY-V1 END === */");
  const store = {};
  const inputs = { aFTScored: "100,100,100,100,100,80,80,80,80,80", aFTAllowed: "100,100,100,100,100,80,80,80,80,80", bFTScored: "100,100,100,100,100,80,80,80,80,80", bFTAllowed: "100,100,100,100,100,80,80,80,80,80", teamAName: "A", teamBName: "B" };
  const ctx = {
    console, Math, JSON, Object, Array, String, Number, Date, isFinite, setTimeout: () => 0, setInterval: () => 0,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    document: { hidden: false, getElementById: id => (id in inputs ? { value: inputs[id] } : null) },
    bbALCanReviveNoPlay: p => /edge|threshold/.test(String(p.noPlayReason || "")),
    bbALBuildPickForEdge: (p, e) => (e > 0 ? "OVER " : "UNDER ") + p.line,
    bbALRecalcProbability: p => { p.recalc = true; },
    getFixtureSideRole: () => "home"
  };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(engineSrc, ctx);
  vm.runInContext("(function(){" + applier + "})();", ctx);
  const E = ctx.BBEvidence, api = ctx.bbEvPromotions;
  t("applier installs", !!api && typeof api.preSim === "function");
  const cfg = { window: 5, wOff: 0.5, hCap: 0.35, lam: 0 };
  const reg = { v: 1, entries: { "projection:nba|ft": { key: "projection:nba|ft", kind: "projection", scope: "nba|ft", state: "CHAMPION", cfg, explanation: "test evidence" },
    "threshold:nba|ft": { key: "threshold:nba|ft", kind: "threshold", scope: "nba|ft", state: "CHAMPION", value: 7, previous: 6, explanation: "thr evidence" } } };
  api.state.registry = reg;
  const cands = [{ marketKey: "ft", proj: 180, line: 175.5 }, { marketKey: "h1", proj: 90 }];
  const n = api.preSim(cands, "NBA", { fixtureMeta: { eventId: "123" } });
  const expect = E.coreProjection({ aS: [100,100,100,100,100,80,80,80,80,80], aA: [100,100,100,100,100,80,80,80,80,80], bS: [100,100,100,100,100,80,80,80,80,80], bA: [100,100,100,100,100,80,80,80,80,80], aH: [], bH: [] }, "ft", cfg) - E.coreProjection({ aS: [100,100,100,100,100,80,80,80,80,80], aA: [100,100,100,100,100,80,80,80,80,80], bS: [100,100,100,100,100,80,80,80,80,80], bA: [100,100,100,100,100,80,80,80,80,80], aH: [], bH: [] }, "ft", E.LIVE_BASELINE);
  t("champion projection applied pre-simulation as replica(cfg) - replica(live)", n === 1 && Math.abs(cands[0].bbEvCorrection - Math.round(expect * 1000) / 1000) < 1e-9 && cands[0].bbEvCorrection > 0, { c: cands[0].bbEvCorrection, expect });
  t("markets without a promotion are untouched", cands[1].bbEvCorrection === undefined);
  const picks = [{ marketKey: "ft", pick: "OVER 175.5", line: 175.5, edge: 6.5 }, { marketKey: "ft", pick: "NO PLAY", line: 175.5, edge: 9, noPlayReason: "edge below required threshold" }];
  api.postSim(picks, "nba", { fixtureMeta: { eventId: "123" } });
  t("provenance stamped on the pick (cfg, arm, explanation)", JSON.parse(picks[0].bbEvLiveCfg).window === 5 && picks[0].bbEvArm === "CHAMPION" && /Evidence-promoted setting/.test(picks[0].note));
  t("promoted threshold blocks a play below it", picks[0].pick === "NO PLAY" && /Evidence-promoted edge threshold 7/.test(picks[0].noPlayReason));
  t("promoted threshold revives a threshold-only NO PLAY and recomputes probability", picks[1].pick === "OVER 175.5" && picks[1].recalc === true);
  const sim = [{ marketKey: "ft", pick: "NO PLAY", line: 175.5, edge: 9, noPlayReason: "edge below required threshold", fullMarketSimulation: {} }];
  api.postSim(sim, "nba", {});
  t("simulation-finalized NO PLAY is never revived", sim[0].pick === "NO PLAY");
  api.kill(true);
  const c2 = [{ marketKey: "ft", proj: 180 }];
  t("kill switch stops every live change", api.preSim(c2, "nba", {}) === 0 && c2[0].bbEvCorrection === undefined);
  api.kill(false);
  api.state.registry = { v: 1, entries: { "projection:nba|ft": Object.assign({}, reg.entries["projection:nba|ft"], { state: "ROLLED_BACK" }) } };
  const c3 = [{ marketKey: "ft", proj: 180 }];
  t("ROLLED_BACK settings are not applied", api.preSim(c3, "nba", {}) === 0);
  t("pre-simulation hook wired after P10", /window\.bbEvPromotions\.preSim\(_p10PreSimCandidates, league, _p10PreSimMeta\)/.test(src) && /return _p10OnlyDelta\(mk\) \+ \(v && bbStrictFinite\(v\.bbEvCorrection\)/.test(src));
}

/* ------------------------------------------------------------- shadow slate */
console.log("# BB-SHADOW-SLATE-V1");
{
  const g = src.match(/<script id="bb-shadow-slate-guard-v1">\(function bbShadowSlateGuard\(\) \{([\s\S]*?)\}\)\(\);<\/script>/);
  t("shadow guard is the first script in <head>", !!g && src.indexOf("<script", src.indexOf("<head>")) === src.indexOf('<script id="bb-shadow-slate-guard-v1">'));
  if (g) {
    const mk = (search) => {
      const calls = [];
      const ctx = { location: { search }, navigator: {}, console: { log() {} }, String, Promise, Error };
      ctx.window = ctx;
      ctx.fetch = (u, i) => { calls.push([u, i && i.method || "GET", i && i.headers]); return Promise.resolve("ok"); };
      vm.createContext(ctx);
      vm.runInContext("(function(){" + g[1] + "})();", ctx);
      return { ctx, calls };
    };
    const normal = mk("");
    t("normal pages are not shadow instances (fetch untouched)", normal.ctx.__bbShadowRun === false && normal.ctx.fetch("https://w/cloud-sync/v3/delta", { method: "POST" }) && normal.calls.length === 1);
    const sh = mk("?bbShadowSlate=1&max=5");
    t("?bbShadowSlate=1 turns the shadow guard on", sh.ctx.__bbShadowRun === true);
    let blockedTracker = false, blockedMeta = false;
    sh.ctx.fetch("https://w/cloud-sync/v3/delta", { method: "POST" }).catch(() => { blockedTracker = true; });
    sh.ctx.fetch("https://w/learn-sync/v1/meta", { method: "POST" }).catch(() => { blockedMeta = true; });
    let bgSyncBlocked = false;
    sh.ctx.fetch("https://w/learn-sync/v1/batches", { method: "POST", headers: { "Content-Type": "application/json" } }).catch(() => { bgSyncBlocked = true; });
    sh.ctx.fetch("https://w/learn-sync/v1/batches", { method: "POST", headers: { "Content-Type": "application/json", "X-BB-Shadow-Upload": "1" } });
    sh.ctx.fetch("https://site.api.espn.com/x");
    setTimeout(() => {}, 0);
    Promise.resolve().then(() => Promise.resolve()).then(() => {
      t("shadow instance cannot write the tracker", blockedTracker);
      t("shadow instance cannot overwrite learner settings (meta)", blockedMeta);
      t("shadow instance can upload learner batches (runner's marked uploads) and read data", sh.calls.some(c => /learn-sync\/v1\/batches/.test(c[0]) && c[1] === "POST") && sh.calls.some(c => /espn/.test(c[0])));
      t("shadow instance: the upload marker never goes on the wire", (() => { const c = sh.calls.find(c => /learn-sync\/v1\/batches/.test(c[0])); return !!c && c[2] && !("X-BB-Shadow-Upload" in c[2]) && c[2]["Content-Type"] === "application/json"; })());
      t("shadow instance: the learner's background sync cannot upload (records go up once, final)", bgSyncBlocked && sh.calls.filter(c => /learn-sync\/v1\/batches/.test(c[0])).length === 1);
    });
  }
  if (g) {
    /* BB-WORKER-BUDGET-V1 */
    const mk2 = (search) => {
      const calls = [];
      const ctx = { location: { search }, navigator: {}, console: { log() {} }, String, Promise, Error, Number, Math, decodeURIComponent };
      ctx.window = ctx;
      ctx.fetch = (u, i) => { calls.push([u, i && i.method || "GET"]); return Promise.resolve("ok"); };
      vm.createContext(ctx);
      vm.runInContext("(function(){" + g[1] + "})();", ctx);
      return { ctx, calls };
    };
    const W = "https://thebetceo-engine.x.workers.dev";
    const rb = mk2("?bbShadowSlate=1&reconstruct=1&workerCap=60");
    const B = rb.ctx.__bbWorkerBudget;
    let liveRefused = false, linesRefused = false, overCap = false;
    rb.ctx.fetch(W + "/sporty/live?_=1").catch(() => { liveRefused = true; });
    rb.ctx.fetch(W + "/sporty/event?id=5").catch(() => { linesRefused = true; });
    t("budget: Live polling and (when rebuilding) Cloudbet lines are refused without a request", rb.calls.length === 0 && B.refusedUnneeded === 2 && B.sent === 0);
    rb.ctx.fetch(W + "/?url=" + encodeURIComponent("https://api.sportradar.com/x?y=1"));
    rb.ctx.fetch(W + "/bb/c?url=" + encodeURIComponent("https://site.api.espn.com/a"));
    rb.ctx.fetch(W + "/learn-sync/v1/batches?ids=a,b");
    rb.ctx.fetch("https://site.api.espn.com/direct");
    t("budget: Worker requests are counted by route (proxy/cache by target host); other hosts are not counted", B.sent === 3 && B.byRoute["proxy api.sportradar.com"] === 1 && B.byRoute["cache site.api.espn.com"] === 1 && B.byRoute["/learn-sync/v1"] === 1 && rb.calls.length === 4);
    for (let i = 0; i < 60; i++) rb.ctx.fetch(W + "/?url=" + encodeURIComponent("https://api.sportradar.com/p" + i)).catch(() => { overCap = true; });
    const sentAtCap = B.sent;
    rb.ctx.fetch(W + "/learn-sync/v1/batches", { method: "POST", headers: { "X-BB-Shadow-Upload": "1" } });
    t("budget: the per-session cap stops further Worker reads (cap 60)", sentAtCap === 60 && B.refusedOverCap === 3);
    t("budget: finished learner uploads still go through after the cap", rb.calls.some(c => /learn-sync\/v1\/batches$/.test(c[0]) && c[1] === "POST") && B.sent === 61);
    const sl = mk2("?bbShadowSlate=1");
    let slLive = false;
    sl.ctx.fetch(W + "/sporty/live").catch(() => { slLive = true; });
    sl.ctx.fetch(W + "/sporty/event?id=5");
    t("budget: whole-slate runs keep Cloudbet line reads, never poll Live, default cap 3000", sl.calls.length === 1 && sl.ctx.__bbWorkerBudget.cap === 3000 && sl.ctx.__bbWorkerBudget.refusedUnneeded === 1);
    Promise.resolve().then(() => Promise.resolve()).then(() => t("budget: refused requests reject (callers see a failure, not data)", liveRefused && linesRefused && overCap));
    const vf = mk2("?bbShadowSlate=1&verifyFast=1");
    let vfUpload = false;
    vf.ctx.fetch(W + "/learn-sync/v1/batches", { method: "POST", headers: { "X-BB-Shadow-Upload": "1" } }).catch(() => { vfUpload = true; });
    vf.ctx.fetch(W + "/sporty/event?id=1").catch(() => {});
    Promise.resolve().then(() => Promise.resolve()).then(() => t("fast re-predict: the snapshot-check page uploads nothing and looks up no lines", vfUpload && vf.calls.length === 0));
    const blk = slice("/* === BB-SHADOW-SLATE-V1 BEGIN === */", "/* === BB-SHADOW-SLATE-V1 END === */");
    t("fast re-predict: unchecked snapshots are removed before upload", /delete b\.fastInputs; status\.fast\.rejected\+\+;/.test(blk) && /if \(!OPT\.dryRun && FAST\) await awaitFastVerdicts\(\);\n  if \(!OPT\.dryRun\) status\.vault = await uploadShadowBatches\(\);/.test(blk));
    t("fast re-predict: pickFixture uses a snapshot only through the checked path", /const _inputsP = _fastP \|\| withErrorBoundary\(fetchESPN, "fetchESPN_pickFixture"\)\(\);/.test(src) && /if \(!snap \|\| snap\.v !== VERSION \|\| snap\.verified !== true\) return false;/.test(src));
    t("budget: rebuild never builds a window from a fetch the cap cut off", /if \(WB && WB\.refusedOverCap > 0\) \{ refuse\(k, "WORKER_BUDGET_REACHED"\);/.test(blk));
    t("budget: a slate capture whose fetch the cap cut is not uploaded", /cut-by-worker-budget/.test(blk) && /function nearWorkerCap\(\)/.test(blk));
  }
  t("auto picks: a shadow run keeps only real picks for import and still writes no tracker picks itself", /const _bbTrackablePicks = trackedToSave\.filter\(p => p && p\.pick !== "NO PLAY" && !p\.isShadow && p\.eventId\);/.test(src) && /const persistableTrackedPicks = window\.__bbShadowRun === true \? \[\] : _bbTrackablePicks;/.test(src));
  t("auto picks: the importer never runs inside a shadow page", /\(function bbAutoPicksInstall\(\) \{\n"use strict";\nif \(window\.__bbShadowRun === true\) return;/.test(src));
  t("headless settle: every slate run settles finished games first and uploads only changed records", /if \(q\.settle !== "0"\) \{ status\.settle = await settleHeadless\(\);/.test(src) && /var changed = L\.batches\.filter\(function \(b\) \{ return b && b\.id && before\[b\.id\] !== undefined && \(before\[b\.id\] !== sig\(b\) \|\| stripped\.indexOf\(b\) >= 0\); \}\);/.test(src) && /delete b\.fastInputs; stripped\.push\(b\);/.test(src));
  {
    const grabS = name => { const i = src.indexOf("function " + name + "("); let d = 0, k = src.indexOf("{", i); for (; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}") { d--; if (!d) break; } } return src.slice(i, k + 1); };
    const engineSrc2 = fs.readFileSync(path.join(__dirname, "..", "shared", "bb-evidence-engine.js"), "utf8");
    const uctx = { console, Math, JSON, Object, Array, String, Number, isFinite, window: {} };
    vm.createContext(uctx); vm.runInContext(engineSrc2, uctx); uctx.window.BBEvidence = uctx.BBEvidence;
    vm.runInContext(grabS("bbALUnrepairableIds") + "\nthis.__u = bbALUnrepairableIds;", uctx);
    const mk = { marketKey: "ft", line: 210.5, side: "OVER", result: "WIN", actualValue: 215 };
    const ids = uctx.__u([
      { id: "NO-TIME", markets: [mk, Object.assign({}, mk, { marketKey: "h1" })] },
      { id: "HAS-ID", eventId: "123", markets: [mk] },
      { id: "HAS-DATE", eventDateMs: Date.UTC(2026, 10, 1), capturedAtMs: Date.UTC(2026, 10, 1) - 3600e3, markets: [mk] },
      { id: "EMPTY", markets: [] },
      { id: "CAPTURED-LATE", eventId: "9", eventDateMs: Date.UTC(2026, 10, 1), capturedAtMs: Date.UTC(2026, 10, 1) + 600e3, markets: [mk] },
      { id: "SAME-TEAM", eventId: "8", teamAName: "Alpha", teamBName: "Alpha", eventDateMs: Date.UTC(2026, 10, 1), capturedAtMs: Date.UTC(2026, 10, 1) - 3600e3, markets: [mk] }
    ]);
    t("unrepairable purge: deletes records no repair can fix (no date and no id, captured after tip-off, same team twice) and keeps repairable ones", JSON.stringify(ids) === JSON.stringify(["NO-TIME", "CAPTURED-LATE", "SAME-TEAM"]), ids);
    t("unrepairable purge: goes through the tombstoned delete path and never re-imports a deleted legacy record", /deleted = await bbALDeleteBatches\(ids\)/.test(src) && /bbALVaultIdSetLoad\(BB_AL_VAULT_TOMBSTONE_KEY, BB_AL_VAULT_TOMBSTONE_CAP\)\.has\(id\)\) return false;/.test(src));
  }
  t("shadow runs never persist tracker picks", /const persistableTrackedPicks = window\.__bbShadowRun === true \? \[\] :/.test(src));
  t("shadow captures are marked shadowSlate", /batch\.shadowSlate = true;/.test(src));
  t("shadow runner only activates in shadow instances", /if \(window\.__bbShadowRun !== true\) return;/.test(slice("/* === BB-SHADOW-SLATE-V1 BEGIN === */", "/* === BB-SHADOW-SLATE-V1 END === */")));
  t("evidence runner does not run inside shadow instances", /if \(window\.__bbShadowRun !== true\) \{\n  setTimeout\(function \(\) \{ run\(false\); \}, 120000\);/.test(src));
}

/* ------------------------------------------------------------- Last-10 rebuild from the game store */
console.log("# BB-L10-RECONSTRUCT-V1");
{
  const engineSrc = fs.readFileSync(path.join(__dirname, "..", "shared", "bb-evidence-engine.js"), "utf8");
  const block = slice("/* === BB-SHADOW-SLATE-V1 BEGIN === */", "/* === BB-SHADOW-SLATE-V1 END === */");
  const grab = name => { const i = block.indexOf("function " + name + "("); let d = 0, k = block.indexOf("{", i); for (; k < block.length; k++) { if (block[k] === "{") d++; else if (block[k] === "}") { d--; if (!d) break; } } return block.slice(i, k + 1); };
  const H = 3600e3, T0 = Date.UTC(2026, 10, 1);
  const store = { teams: { "1": "Alpha", "2": "Beta", "3": "Gamma" }, games: {} };
  const add = (id, t, h, a, hq, aq) => { store.games["qx:espn:C:2026:nba:" + id] = { t, h, a, se: "S26", utn: "nba", ut: "nba", rv: true, hr: hq.reduce((x, y) => x + y), ar: aq.reduce((x, y) => x + y), hp: hq, ap: aq, competitionId: "C" }; };
  for (let i = 0; i < 12; i++) add("a" + i, T0 + i * 48 * H, "1", "3", [25 + i, 25, 25, 25], [20, 20, 20, 20]);
  for (let i = 0; i < 12; i++) add("b" + i, T0 + i * 48 * H, "3", "2", [22, 22, 22, 22], [30, 30, 30, 30 + i]);
  add("h1", T0 + 3 * 48 * H + 6 * H, "1", "2", [28, 28, 28, 28], [21, 21, 21, 21]);
  const target = T0 + 11 * 48 * H + 12 * H;
  const pred = target - 4 * H;
  add("leak", pred - 2 * H, "1", "3", [99, 99, 99, 99], [1, 1, 1, 1]);
  const ctx = { console, Math, JSON, Object, Array, String, Number, isFinite, window: {}, selectedTeamIds: {}, bbQxStoreLoad: () => store };
  vm.createContext(ctx);
  vm.runInContext(engineSrc, ctx);
  ctx.window.BBEvidence = ctx.BBEvidence;
  /* the page's own regulation-only helper (D01): rebuilt rows never carry overtime points */
  const regSrc = src.slice(src.indexOf("function bbQxRegOnlyRecord("), src.indexOf("\nfunction bbQxPeriods("));
  vm.runInContext(regSrc, ctx);
  vm.runInContext(["lk", "rNorm", "rStoreSeries"].map(grab).join("\n") + "\nthis.__r = rStoreSeries;", ctx);
  const out = ctx.__r({ homeTeam: "Alpha", awayTeam: "Beta", eventId: "T1" }, "nba", pred);
  t("rebuild builds every market's window from the game store", !out.error && ["ft", "h1", "h2", "q1", "q2", "q3", "q4"].every(p => out.series[p]), out.error);
  t("Last-10 is capped at 10 and newest first (games 11-12 stripped)", out.series.ft.aS.length === 10 && out.series.ft.bS.length === 10 && out.series.ft.aS[0] > out.series.ft.aS[9]);
  {
    /* overtime game: regulation 100-100, final 117-108 with a verified OT period -> the rebuilt row is 100-100 */
    const otStore = JSON.parse(JSON.stringify(store));
    const k = "qx:espn:C:2026:nba:a10", g = otStore.games[k];
    g.hp = [25, 25, 25, 25, 17]; g.ap = [25, 25, 25, 25, 8]; g.hr = 117; g.ar = 108; g.ot = true;
    const k2 = "qx:espn:C:2026:nba:a9", g2 = otStore.games[k2];
    g2.hp = [25, 25, 25, 25]; g2.ap = [25, 25, 25, 25]; g2.hr = 112; g2.ar = 108; /* unverified final != regulation -> excluded */
    ctx.bbQxStoreLoad = () => otStore;
    const o2 = ctx.__r({ homeTeam: "Alpha", awayTeam: "Beta", eventId: "T1" }, "nba", pred);
    ctx.bbQxStoreLoad = () => store;
    t("rebuild uses regulation-only scores (overtime stripped, unverified finals excluded)", !o2.error && o2.series.ft.aS.indexOf(117) < 0 && o2.series.ft.aS.indexOf(109) < 0 && o2.series.ft.aS.indexOf(100) >= 0 && o2.series.ft.aS.length === 10, o2.error || o2.series.ft.aS);
  }
  t("a game that finished after the prediction time never enters the window", out.series.ft.aS.indexOf(396) === -1 && out.series.q1.aS.indexOf(99) === -1);
  t("period windows come from period scores, never full-game scores", out.series.q1.aS[0] === 36 && out.series.h1.bA[0] === 44 && out.series.q4.bS[0] === 41);
  t("H2H uses only meetings before the prediction", out.series.ft.aH.length === 1 && out.series.ft.aH[0] === 112 && out.series.ft.bH[0] === 84);
  t("ambiguous or unknown teams are refused", ctx.__r({ homeTeam: "Nobody", awayTeam: "Beta" }, "nba", pred).error === "TEAM_NOT_IN_STORE");
  /* the real game store keeps Unix SECONDS: the same games in seconds must give the same windows
     (before 2026-12-14 every stored game looked older than the cutoff and later games leaked in) */
  {
    const secStore = { teams: store.teams, games: {} };
    Object.keys(store.games).forEach(k => { secStore.games[k] = Object.assign({}, store.games[k], { t: Math.floor(store.games[k].t / 1000) }); });
    const c2 = Object.assign({}, ctx, { bbQxStoreLoad: () => secStore, window: {} });
    vm.createContext(c2);
    vm.runInContext(engineSrc, c2);
    c2.window.BBEvidence = c2.BBEvidence;
    vm.runInContext(regSrc, c2);
    vm.runInContext(["lk", "rNorm", "rStoreSeries"].map(grab).join("\n") + "\nthis.__r = rStoreSeries;", c2);
    const o2 = c2.__r({ homeTeam: "Alpha", awayTeam: "Beta", eventId: "T1" }, "nba", pred);
    t("store times in seconds: a game that finished after the prediction never enters the window", !o2.error && o2.series.ft.aS.indexOf(396) === -1 && o2.series.q1.aS.indexOf(99) === -1, o2.error);
    t("store times in seconds give exactly the same windows as milliseconds", !o2.error && JSON.stringify(o2.series) === JSON.stringify(out.series));
  }

  /* ---- V3: missing final values filled from the stored final, only when the saved result agrees ---- */
  {
    const grabSrc = name => { const i = src.indexOf("function " + name + "("); let d = 0, k = src.indexOf("{", i); for (; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}") { d--; if (!d) break; } } return src.slice(i, k + 1); };
    const fctx = { console, Math, JSON, Object, Array, String, Number, isFinite, bbALNum: v => (v == null || v === "" || !isFinite(Number(v)) ? null : Number(v)) };
    vm.createContext(fctx);
    vm.runInContext([grabSrc("bbALActualForMarket"), grabSrc("bbALScoreResult"), grab("rStoreScores"), grab("rFillActuals")].join("\n") + "\nthis.__s = rStoreScores; this.__f = rFillActuals;", fctx);
    /* home 1 (Team A) 100-90 in regulation: quarters 25/22, 25/23, 25/22, 25/23 */
    const fin = { h: "1", a: "2", rv: true, rp: 4, hr: 100, ar: 90, hp: [25, 25, 25, 25], ap: [22, 23, 22, 23], ot: false };
    const sc = fctx.__s(fin, "1");
    const mk = (marketKey, side, line, result) => ({ marketKey, side, line, result, actualValue: null });
    const ms = [mk("ft", "OVER", 185.5, "WIN"), mk("h1", "UNDER", 96.5, "WIN"), mk("q1", "OVER", 48.5, "LOSS"), mk("team_a", "OVER", 95.5, "WIN"), mk("ft", "UNDER", 185.5, "WIN")];
    const r1 = fctx.__f(ms, sc);
    t("final values: filled where the stored final grades to the saved result (FT 190, 1H 95, Q1 47, Team A 100)", ms[0].actualValue === 190 && ms[1].actualValue === 95 && ms[2].actualValue === 47 && ms[3].actualValue === 100 && r1.filled === 4);
    t("final values: a saved result the stored final disagrees with is flagged, never filled", ms[4].actualValue === null && ms[4].actualValueConflict && ms[4].actualValueConflict.gradedResult === "LOSS" && r1.conflicts === 1);
    const otGame = Object.assign({}, fin, { ot: true });
    const ms2 = [mk("ft", "OVER", 185.5, "WIN"), mk("h1", "UNDER", 96.5, "WIN")];
    const r2 = fctx.__f(ms2, fctx.__s(otGame, "1"));
    t("final values: an overtime game never fills a full-time market (its OT points are not stored); halves still fill", ms2[0].actualValue === null && ms2[1].actualValue === 95 && r2.unsupported === 1);
    t("final values: Team A is the away side when the store has it away", fctx.__s(fin, "2").regulationTeamAScore === 90 && fctx.__s(fin, "2").roleA === "away");
    t("final values: a stored game whose periods don't add up is not used", fctx.__s(Object.assign({}, fin, { hp: [25, 25, 25, 24] }), "1") === null);
  }

  /* ---- strict overall window: exact competition + current season only (live bbStrictL10Window) ---- */
  const ss = { teams: { "1": "Alpha", "2": "Beta", "9": "Other" }, games: {} };
  const sadd = (id, t, h, a, se, comp, hs) => { ss.games["qx:espn:" + comp + ":" + se + ":nba:" + id] = { t, h, a, se, competitionId: comp, utn: "nba", ut: "nba", rv: true, rp: 4, hr: hs, ar: 90, hp: [hs / 4, hs / 4, hs / 4, hs / 4], ap: [23, 22, 23, 22] }; };
  for (let i = 0; i < 7; i++) sadd("cur" + i, T0 + (200 + i) * 24 * H, "1", "9", "S2", "LIGA", 100);
  for (let i = 0; i < 6; i++) sadd("old" + i, T0 + (50 + i) * 24 * H, "1", "9", "S1", "LIGA", 140);
  sadd("cup", T0 + 208 * 24 * H, "1", "9", "S2", "CUP", 200);
  for (let i = 0; i < 12; i++) sadd("bb" + i, T0 + (195 + i) * 24 * H, "9", "2", "S2", "LIGA", 80);
  sadd("tgt", T0 + 220 * 24 * H, "1", "2", "S2", "LIGA", 100);
  const sctx = { console, Math, JSON, Object, Array, String, Number, isFinite, window: {}, selectedTeamIds: {}, bbQxStoreLoad: () => ss };
  vm.createContext(sctx);
  vm.runInContext(engineSrc, sctx);
  sctx.window.BBEvidence = sctx.BBEvidence;
  vm.runInContext(regSrc, sctx);
  vm.runInContext(["lk", "rNorm", "rStoreSeries"].map(grab).join("\n") + "\nthis.__r = rStoreSeries;", sctx);
  const so = sctx.__r({ teamAName: "Alpha", teamBName: "Beta", homeTeam: "Alpha", awayTeam: "Beta", roleA: "home", eventId: "tgt" }, "nba", T0 + 220 * 24 * H - 5 * H);
  t("strict season: last season's games never fill the overall window (7 current only)", !so.error && so.series.ft.aS.length === 7 && so.series.ft.aS.every(v => v === 100), so.error || so.series.ft.aS);
  t("strict season: a short current season is labelled CURRENT_SEASON_INCOMPLETE (live gives NO PLAY)", so.strict.status === "CURRENT_SEASON_INCOMPLETE" && so.strict.seasonId === "S2" && so.strict.currentSeasonGamesA === 7);
  t("strict competition: a cup game (other competition) is excluded from the window", so.series.ft.aS.indexOf(200) === -1 && so.strict.competitionId === "LIGA" && so.strict.competitionStrict === true);
  t("venue windows keep their own #180 rule: previous-season games pad the venue side", so.venue.A.home.n === 10 && so.venue.A.home.seasonPadded.ft === 3 && so.venue.A.home.ft.scored.indexOf(200) === -1);
  const noSeason = JSON.parse(JSON.stringify(ss)); Object.values(noSeason.games).forEach(g => { delete g.se; });
  sctx.bbQxStoreLoad = () => noSeason;
  t("unknown season identity is refused (live: empty window)", sctx.__r({ teamAName: "Alpha", teamBName: "Beta", homeTeam: "Alpha", awayTeam: "Beta", roleA: "home", eventId: "tgt" }, "nba", T0 + 220 * 24 * H - 5 * H).error === "SEASON_IDENTITY_UNKNOWN");

  /* ---- venue (home/away) windows: AUDIT-LOCKED #180 current-season-first + #148 cohorts ---- */
  const vs = { teams: { "1": "Alpha", "2": "Beta", "9": "Other" }, games: {} };
  const vadd = (id, t, h, a, se, hq, aq) => { vs.games["qx:espn:C:" + se + ":nba:" + id] = { t, h, a, se, utn: "nba", ut: "nba", rv: !!hq, rp: 4, hr: hq ? hq.reduce((x, y) => x + y) : 100, ar: aq ? aq.reduce((x, y) => x + y) : 90, hp: hq, ap: aq }; };
  const Q = [25, 25, 25, 25], O = [20, 20, 20, 20];
  /* Alpha at HOME: 6 games this season (S2) + 8 last season (S1); away: 12 this season */
  for (let i = 0; i < 6; i++) vadd("ch" + i, T0 + (100 + i) * 24 * H, "1", "9", "S2", Q, O);
  for (let i = 0; i < 8; i++) vadd("ph" + i, T0 + (10 + i) * 24 * H, "1", "9", "S1", Q, O);
  for (let i = 0; i < 12; i++) vadd("ca" + i, T0 + (110 + i) * 24 * H, "9", "1", "S2", O, i === 11 ? null : Q);
  /* Beta away: 11 this season; one finishes after the prediction (must be excluded) */
  for (let i = 0; i < 11; i++) vadd("ba" + i, T0 + (100 + i) * 24 * H, "9", "2", "S2", O, Q);
  const vtarget = T0 + 130 * 24 * H, vpred = vtarget - 5 * H;
  vadd("late", vpred - 1 * H, "9", "2", "S2", O, [90, 90, 90, 90]);
  const vctx = { console, Math, JSON, Object, Array, String, Number, isFinite, window: {}, selectedTeamIds: {}, bbQxStoreLoad: () => vs };
  vm.createContext(vctx);
  vm.runInContext(engineSrc, vctx);
  vctx.window.BBEvidence = vctx.BBEvidence;
  vm.runInContext(regSrc, vctx);
  vm.runInContext(["lk", "rNorm", "rStoreSeries"].map(grab).join("\n") + "\nthis.__r = rStoreSeries;", vctx);
  const v = vctx.__r({ teamAName: "Alpha", teamBName: "Beta", homeTeam: "Alpha", awayTeam: "Beta", roleA: "home", eventId: "T9" }, "nba", vpred);
  t("venue windows are built for both teams and both venue sides", !v.error && v.venue && v.venue.A.home && v.venue.A.away && v.venue.B.away, v.error);
  t("#180: current season first, previous season pads ONLY up to 10 (6 current + 4 padded)", v.venue.A.home.n === 10 && v.venue.A.home.seasonPadded.ft === 4 && v.venue.A.home.ids.slice(0, 6).every(id => /^ch/.test(id)), v.venue.A.home);
  t("#180: a side the current season fills to 10 is never padded", v.venue.A.away.n === 10 && v.venue.A.away.seasonPadded.ft === 0);
  t("#148 + D01 (V4): a game with no period scores cannot prove its regulation score, so no cohort uses it; FT, half and quarter windows still fill 10", v.venue.A.away.ids[0] === "ca10" && v.venue.A.away.ids.indexOf("ca11") < 0 && v.venue.A.away.n === 10 && v.venue.A.away.quarterN === 10 && v.venue.A.away.halfN === 10 && v.venue.A.away.q1.scored.length === 10, v.venue.A.away.ids);
  t("venue windows are cut at the original prediction time", v.venue.B.away.n === 10 && v.venue.B.away.ids.indexOf("late") === -1 && v.venue.B.away.ft.scored.indexOf(360) === -1);
  t("the sides used for this game follow roleA (A home, B away) and report full 10/10", v.venue.used.A === "home" && v.venue.used.B === "away" && v.venue.used.full === true);
  t("formEligibleN = venue games inside the overall Last-10 (what the live home-court form uses): Alpha's last 10 were all away", v.venue.A.away.formEligibleN === 10 && v.venue.A.home.formEligibleN === 0);
  const vAway = vctx.__r({ teamAName: "Beta", teamBName: "Alpha", homeTeam: "Alpha", awayTeam: "Beta", roleA: "away", eventId: "T9" }, "nba", vpred);
  t("when Team A was the away side, A uses its away window and B its home window", !vAway.error && vAway.venue.used.A === "away" && vAway.venue.used.B === "home" && vAway.series.ft.aS.length === 10);
}

/* ------------------------------------------------------------- iPhone input UX (owner order 2026-12-14) */
console.log("# no tap zoom + handicap keyboard");
{
  t("owner order: inputs keep their original size (no 16px minimum); iPhone/iPad stop tap zoom with maximum-scale=1 instead (pinch still works on iOS)", !/font-size:\s*max\(16px/.test(src) && /bb-ios-no-focus-zoom-v1/.test(src) && /maximum-scale=1, viewport-fit=cover"\);/.test(src));
  t("double-tap zoom blocked on every control (touch-action: manipulation)", /input, select, textarea, button, label, a, \[role="button"\], \.section, summary \{ touch-action: manipulation; \}/.test(src));
  const vp = (src.match(/<meta\s+name="viewport"\s+content="([^"]+)"/) || [])[1] || "";
  t("pinch-zoom stays enabled (no maximum-scale / user-scalable=no in the viewport)", !!vp && !/maximum-scale|user-scalable\s*=\s*no/i.test(vp), vp);
  t("FT handicap opens the full keyboard (minus/plus signs available)", /<input id="hcpMarket"[^>]*inputmode="text"/.test(src) && !/<input id="hcpMarket"[^>]*inputmode="decimal"/.test(src));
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

setTimeout(() => {
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
}, 50);
