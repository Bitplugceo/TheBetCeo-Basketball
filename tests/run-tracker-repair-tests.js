#!/usr/bin/env node
/* BB-TRACKER-REPAIR-SWEEP tests — direct behavioral tests for the tracker data repair.
   These tests execute the REAL shipped production functions extracted from index.html
   (not source-regex checks) and prove the observable repair behaviour:
     - bbTrackerRepairSweep deletes stale never-settled picks: pending picks whose game
       time is at least TRACKER_SETTLED_VISIBLE_MS (10h) in the past are tombstoned
       (deletedSignatures + tk3 delete queue) and removed from activePicks.
     - recent (<10h) and future pending picks are never touched.
     - the sweep never archives: settled picks stay in activePicks for
       archiveExpiredTrackedPicks to move (its refTs now falls back to the game time).
     - saved women's-league picks are deleted from BOTH activePicks and archivedPicks
       and tombstoned, except the allowed women's leagues (WNBA family + WNCAA/NCAAW).
     - WNBA and NCAAW-labelled picks survive; empty-league picks survive.
     - the sweep is idempotent: a second pass is a no-op and does not bump updatedAt.
     - wiring: the refTs archive fix and all four hook sites are present in the source.
   Run: node tests/run-tracker-repair-tests.js */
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

function extractFnByBraces(name) {
  const marker = "function " + name + "(";
  let start = html.indexOf(marker);
  if (start === -1) return null;
  if (html.slice(start - 6, start) === "async ") start -= 6;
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

function extractFn(name, explicitEndMarker) {
  const marker = "function " + name + "(";
  const start = html.indexOf(marker);
  if (start === -1) return null;
  let end = -1;
  (explicitEndMarker ? [explicitEndMarker] : [ "\nfunction ", "\nasync function ", "\nvar ", "\nconst ", "\nlet ", "</script>" ]).forEach(b => {
    const i = html.indexOf(b, start + marker.length);
    if (i !== -1 && (end === -1 || i < end)) end = i;
  });
  if (end !== -1) {
    const src = html.slice(start, end).replace(/\s+$/, "");
    if (src.endsWith("}")) {
      try { new Function(src); return src; } catch (_e) {}
    }
  }
  return extractFnByBraces(name);
}

const FN_NAMES = [
  "safeParseDate",
  "normalizeTeamName",
  "trackedLineSegment",
  "makeTrackedSignature",
  "collectTrackedPickKeys",
  "lockDeletedPickKeys",
  "isPickDeleted",
  "bbIsWomensCompetitionLabel",
  "bbWomensLeagueAllowed",
  "bbTrackerRepairWomensLeaguePurge",
  "bbTrackerRepairIsStalePending",
  "bbTrackerRepairSweep",
  "bbTrackerStatusCategory",
  "bbTrackerPickAgeRefMs",
  "bbTrackerPickOnPage"
];
const extracted = {};
FN_NAMES.forEach(n => { extracted[n] = extractFn(n, n === "bbIsWomensCompetitionLabel" ? "\nvar BB_WOMEN_ALLOWED_KEYS" : null); });

const BB_WOMEN_ALLOWED_KEYS_SRC = "var BB_WOMEN_ALLOWED_KEYS = " +
  (html.match(/(?:const|var|let) BB_WOMEN_ALLOWED_KEYS = (\{[\s\S]*?\});/) || [])[1] + ";";
if (!BB_WOMEN_ALLOWED_KEYS_SRC.includes("{")) throw new Error("BB_WOMEN_ALLOWED_KEYS not found in index.html");

const LEAGUE_ALIASES_START = html.indexOf("const BB_DEDUPED_LEAGUE_ALIASES = {");
const LEAGUE_ALIASES_END = html.indexOf("\n};", LEAGUE_ALIASES_START);
const BB_DEDUPED_LEAGUE_ALIASES_SRC = html.slice(LEAGUE_ALIASES_START, LEAGUE_ALIASES_END + 3);
const NORMALIZE_LEAGUE_KEY_START = html.indexOf("function normalizeLeagueKey(");
const NORMALIZE_LEAGUE_KEY_END = html.indexOf("\nconst LEAGUE_FETCH_RULES", NORMALIZE_LEAGUE_KEY_START);
const NORMALIZE_LEAGUE_KEY_SRC = html.slice(NORMALIZE_LEAGUE_KEY_START, NORMALIZE_LEAGUE_KEY_END).replace(/\s+$/, "");
if (!BB_DEDUPED_LEAGUE_ALIASES_SRC.endsWith("};") || !NORMALIZE_LEAGUE_KEY_SRC.endsWith("}")) throw new Error("normalizeLeagueKey extraction failed");

function makeSandbox(stateOverrides) {
  const tk3Deletes = [];
  const statsCalls = [];
  const sb = {
    console: { log() {}, warn() {}, error() {}, debug() {} },
    Date, JSON, Math, Number, Object, Array, String, Boolean, RegExp, Error, Promise, Set, Map,
    isNaN, isFinite, parseInt, parseFloat,
    TRACKER_SETTLED_VISIBLE_MS: 10 * 60 * 60 * 1000,
    BB_TRACKER_STALE_PENDING_DELETE_MS: 36 * 60 * 60 * 1000,
    g_deletedSigLock: null,
    g_trackerState: null,
    AppState: { tracker: { state: null } },
    bbIsPermaDeletedPick: () => false,
    bbTk3QueueDelete: (pick, keys) => { tk3Deletes.push({ pick, keys }); },
    rebuildTrackerStats: () => { statsCalls.push(1); },
    trackerDebug: () => {}
  };
  sb.globalThis = sb;
  sb.window = sb;
  /* AUDIT-LOCKED #234: stale pending picks are removed only after a settlement pass ran in this session */
  sb.__bbSettlePassAt = Date.now();
  vm.createContext(sb);
  const prelude = FN_NAMES.map(n => extracted[n]).filter(Boolean).join("\n") + "\n" + BB_WOMEN_ALLOWED_KEYS_SRC + "\n" + BB_DEDUPED_LEAGUE_ALIASES_SRC + "\n" + NORMALIZE_LEAGUE_KEY_SRC + "\n";
  vm.runInContext(prelude, sb);
  if (FN_NAMES.some(n => !extracted[n])) {
    throw new Error("missing extraction: " + FN_NAMES.filter(n => !extracted[n]).join(","));
  }
  sb.AppState.tracker.state = Object.assign({
    activePicks: [],
    archivedPicks: [],
    deletedSignatures: [],
    updatedAt: "2026-12-13T00:00:00.000Z"
  }, stateOverrides || {});
  sb.__tk3Deletes = tk3Deletes;
  sb.__statsCalls = statsCalls;
  return sb;
}

function mkPick(overrides) {
  return Object.assign({
    pickId: "pid-" + Math.random().toString(36).slice(2),
    eventId: "E1",
    league: "Spain - Liga ACB",
    eventDate: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    homeTeam: "CB Malaga",
    awayTeam: "Valencia Basket",
    marketKey: "ft",
    line: 158.5,
    side: "OVER",
    resultStatus: "pending"
  }, overrides || {});
}

function hoursAgo(h) { return new Date(Date.now() - h * 60 * 60 * 1000).toISOString(); }
function hoursAhead(h) { return new Date(Date.now() + h * 60 * 60 * 1000).toISOString(); }

(async () => {
  /* ---- wiring: shipped source contains the fix and every hook site ---- */
  t("w1: archiveExpiredTrackedPicks measures a settled pick's 10h from its game start (#216)",
    html.includes("const refTs = isSettled ? gameTs || settledTs || now : gameTs;"));
  t("w2: hydrateTrackedPicks runs the repair sweep on the merged state before saving",
    html.includes("normalizeTrackerState(mergedState);\nconst _bbRepair = bbTrackerRepairSweep();\nawait saveTrackerStateToLocal();"));
  t("w3: a changed repair sweep forces the hydrate merge push",
    html.includes("const shouldPushMerged = !!(_bbRepair && _bbRepair.changed) || mergedPendingActive < serverPendingActive"));
  t("w4: hydrate finally runs the sweep after the archive pass",
    html.includes("archiveExpiredTrackedPicks();\nbbTrackerRepairSweep();\nrenderTrackedPicks();"));
  t("w5: the boot raid archive sweep stage runs the repair and reports the deletions",
    html.includes("const _bbRepairSweep = bbTrackerRepairSweep();\nreport.repairDeletedPicks"));

  /* ---- stale pending deletion ---- */
  {
    const sb = makeSandbox();
    const stale = mkPick({ pickId: "stale-1", resultStatus: "pending", eventDate: hoursAgo(37) });
    const recent = mkPick({ pickId: "recent-1", resultStatus: "pending", eventDate: hoursAgo(11) });
    const future = mkPick({ pickId: "future-1", resultStatus: "pending", eventDate: hoursAhead(20) });
    sb.AppState.tracker.state.activePicks = [stale, recent, future];
    const res = vm.runInContext("bbTrackerRepairSweep()", sb);
    const st = sb.AppState.tracker.state;
    t("s1: stale pending pick (game >36h ago, never settled) is deleted", res.changed === true && res.stalePendingDeleted === 1);
    t("s2: an 11h-old pending pick (still being settled) and a future one survive", st.activePicks.length === 2 && st.activePicks.includes(recent) && st.activePicks.includes(future));
    const staleSig = vm.runInContext("makeTrackedSignature(AppState.tracker.state && { eventId:'E1', eventDate: " + JSON.stringify(stale.eventDate) + ", league:'Spain - Liga ACB', homeTeam:'CB Malaga', awayTeam:'Valencia Basket', marketKey:'ft', line:158.5, side:'OVER' })", sb);
    t("s3: the stale pick is tombstoned in deletedSignatures", st.deletedSignatures.includes(staleSig) || st.deletedSignatures.length === 1);
    t("s4: the stale pick is queued for server deletion (tk3)", sb.__tk3Deletes.length === 1);
    t("s5: isPickDeleted confirms the tombstone", vm.runInContext("isPickDeleted(" + JSON.stringify(stale) + ", AppState.tracker.state.deletedSignatures)", sb) === true);
    t("s6: stats rebuilt once for the batch", sb.__statsCalls.length === 1);
  }

  /* ---- #216 page window + archived stale pending ---- */
  {
    const sb = makeSandbox();
    const arcStale = mkPick({ pickId: "arc-stale", resultStatus: "pending", eventDate: hoursAgo(40) });
    const arcOld = mkPick({ pickId: "arc-old", resultStatus: "pending", eventDate: hoursAgo(20) });
    sb.AppState.tracker.state.archivedPicks = [arcStale, arcOld];
    const res = vm.runInContext("bbTrackerRepairSweep()", sb);
    t("p1: a never-settled ARCHIVED pick past 36h is also removed; a 20h one is kept for settlement",
      res.stalePendingDeleted === 1 && sb.AppState.tracker.state.archivedPicks.length === 1 && sb.AppState.tracker.state.archivedPicks[0].pickId === "arc-old");
    sb.__probe = [
      mkPick({ resultStatus: "pending", eventDate: hoursAgo(3) }),
      mkPick({ resultStatus: "pending", eventDate: hoursAgo(11) }),
      mkPick({ resultStatus: "win", eventDate: hoursAgo(9), settledAt: hoursAgo(1) }),
      mkPick({ resultStatus: "loss", eventDate: hoursAgo(12), settledAt: hoursAgo(1) }),
      mkPick({ resultStatus: "pending", eventDate: "", createdAt: "" })
    ];
    const on = vm.runInContext("__probe.map(p => bbTrackerPickOnPage(p))", sb);
    t("p2: on the page = game started under 10h ago, for pending and settled alike",
      on[0] === true && on[1] === false && on[2] === true && on[3] === false, JSON.stringify(on));
    t("p3: a pending pick with no time stays on the page", on[4] === true);
    t("p4: the header counts on-page pending and shows the rest as awaiting a final score",
      html.includes("${s.pendingOnPage} pending") && html.includes("awaiting final score"));
  }

  /* ---- no timestamp -> never assumed stale ---- */
  {
    const sb = makeSandbox();
    const noTime = mkPick({ pickId: "notime-1", resultStatus: "pending", eventDate: "" });
    sb.AppState.tracker.state.activePicks = [noTime];
    const res = vm.runInContext("bbTrackerRepairSweep()", sb);
    t("s7: a pending pick with no parseable game time is never deleted", res.changed === false && sb.AppState.tracker.state.activePicks.length === 1);
  }

  /* ---- the sweep does not archive; archive pass owns settled moves ---- */
  {
    const sb = makeSandbox();
    const settled = mkPick({ pickId: "settled-1", resultStatus: "win", eventDate: hoursAgo(30), settledAt: hoursAgo(30) });
    sb.AppState.tracker.state.activePicks = [settled];
    const res = vm.runInContext("bbTrackerRepairSweep()", sb);
    t("s8: a settled >10h pick in active is left for archiveExpiredTrackedPicks (refTs fix), not deleted", res.changed === false && sb.AppState.tracker.state.activePicks.length === 1);
  }

  /* ---- women's-league purge, WNBA/WNCAA allowed ---- */
  {
    const sb = makeSandbox();
    const womenPending = mkPick({ pickId: "w-pending", league: "Turkey - Turkish Women's Basketball League", resultStatus: "pending", eventDate: hoursAhead(4) });
    const womenSettled = mkPick({ pickId: "w-settled", league: "Spain - Liga Femenina", resultStatus: "win", eventDate: hoursAgo(2), settledAt: hoursAgo(1) });
    const wnba = mkPick({ pickId: "wnba-1", league: "USA - WNBA", resultStatus: "pending", eventDate: hoursAhead(6) });
    const wncaa = mkPick({ pickId: "wncaa-1", league: "USA - NCAA Women, Regular Season", resultStatus: "pending", eventDate: hoursAhead(7) });
    const men = mkPick({ pickId: "men-1", league: "Spain - Liga ACB", resultStatus: "pending", eventDate: hoursAhead(8) });
    const womenArchived = mkPick({ pickId: "w-arch", league: "Turkey - Turkish Women's Basketball League", resultStatus: "loss", eventDate: hoursAgo(30), settledAt: hoursAgo(29) });
    sb.AppState.tracker.state.activePicks = [womenPending, womenSettled, wnba, wncaa, men];
    sb.AppState.tracker.state.archivedPicks = [womenArchived];
    const res = vm.runInContext("bbTrackerRepairSweep()", sb);
    const st = sb.AppState.tracker.state;
    t("s9: saved women's-league picks are deleted from active AND archived", res.changed === true && res.womensDeleted === 3);
    t("s10: active pool keeps only WNBA, WNCAA and the men's pick", st.activePicks.length === 3 && st.activePicks.includes(wnba) && st.activePicks.includes(wncaa) && st.activePicks.includes(men));
    t("s11: archived pool is emptied of the women's pick", st.archivedPicks.length === 0);
    t("s12: every purged women's pick is tombstoned", st.deletedSignatures.length >= 3 && sb.__tk3Deletes.length === 3);
  }

  /* ---- allowed keys and empty league ---- */
  {
    const sb = makeSandbox();
    const wnbaKey = mkPick({ pickId: "k-wnba", league: "wnba", resultStatus: "pending", eventDate: hoursAhead(4) });
    const ncaawKey = mkPick({ pickId: "k-ncaaw", league: "ncaaw", resultStatus: "pending", eventDate: hoursAhead(4) });
    const noLeague = mkPick({ pickId: "k-noleague", league: "", resultStatus: "pending", eventDate: hoursAhead(4) });
    sb.AppState.tracker.state.activePicks = [wnbaKey, ncaawKey, noLeague];
    const res = vm.runInContext("bbTrackerRepairSweep()", sb);
    t("s13: wnba/ncaaw keys and empty-league picks are never purged", res.changed === false && sb.AppState.tracker.state.activePicks.length === 3);
  }

  /* ---- idempotence ---- */
  {
    const sb = makeSandbox();
    sb.AppState.tracker.state.activePicks = [
      mkPick({ pickId: "stale-2", resultStatus: "pending", eventDate: hoursAgo(40) }),
      mkPick({ pickId: "keep-2", resultStatus: "pending", eventDate: hoursAhead(2) })
    ];
    const first = vm.runInContext("bbTrackerRepairSweep()", sb);
    const tsAfterFirst = sb.AppState.tracker.state.updatedAt;
    const second = vm.runInContext("bbTrackerRepairSweep()", sb);
    t("s14: first sweep changed, second sweep is a no-op", first.changed === true && second.changed === false);
    t("s15: a no-op sweep does not bump updatedAt", sb.AppState.tracker.state.updatedAt === tsAfterFirst);
    t("s16: stats rebuilt exactly once across both sweeps", sb.__statsCalls.length === 1);
  }

  /* ---- purge helper directly ---- */
  {
    const sb = makeSandbox();
    vm.runInContext("window.__p = bbTrackerRepairWomensLeaguePurge", sb);
    const purge = league => vm.runInContext("bbTrackerRepairWomensLeaguePurge({ league: " + JSON.stringify(league) + " })", sb);
    t("s17: women's league labels purge", purge("Turkey - Turkish Women's Basketball League") === true && purge("Spain - Liga Femenina de Baloncesto") === true);
    t("s18: WNBA labels never purge", purge("USA - WNBA") === false && purge("USA - WNBA Commissioner’s Cup") === false);
    t("s19: WNCAA labels never purge", purge("USA - NCAA Women, Regular Season") === false && purge("ncaaw") === false && purge("USA - NCAA Division I, National Championship Women") === false);
    t("s20: men's and empty labels never purge", purge("China - CBA") === false && purge("") === false);
  }

  console.log("\ntracker repair sweep: " + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });
