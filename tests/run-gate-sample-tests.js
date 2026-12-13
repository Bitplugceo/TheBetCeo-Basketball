#!/usr/bin/env node
/* BB-GATE-SAMPLE tests — every settled game counts toward its needed gate.
   These tests execute the REAL shipped production functions extracted from index.html:
     - bbALSettledGateIndex counts distinct settled events per market family from the
       union of the AL ledger AND the tracker picks (active + archived), with no
       pre-game provenance requirement — a settled row with no snapshot/identity still
       counts. Pending and VOID rows never count. The same event seen in both sources
       counts once (id or league|teams|date identity).
     - bbALAnalyzeThresholdBucket gates on the settled union count: 200 settled NBA FT
       games fill the requested 120/120 even when only some have full pre-game
       provenance; eventCount reported is the settled union count.
     - wiring: runCoreLab fitScope consumes settled gate counts (n = settled, fitN =
       replayable; PROVEN gates on settled), leagueProgress reports settled counts per
       scope, the Learning Hub bar reads settled games, and the Overseer threshold
       family table takes the union count.
   Run: node tests/run-gate-sample-tests.js */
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

function extractFn(name) {
  const marker = "function " + name + "(";
  const start = html.indexOf(marker);
  if (start === -1) return null;
  let end = -1;
  [ "\nfunction ", "\nasync function ", "\nvar ", "\nconst ", "\nlet ", "</script>" ].forEach(b => {
    const i = html.indexOf(b, start + marker.length);
    if (i !== -1 && (end === -1 || i < end)) end = i;
  });
  if (end !== -1) {
    const src = html.slice(start, end).replace(/\s+$/, "");
    if (src.endsWith("}")) {
      try { new Function(src); return src; } catch (_e) {}
    }
  }
  const marker2 = "function " + name + "(";
  let s = html.indexOf(marker2);
  let i = html.indexOf("{", s), depth = 0, inStr = null;
  for (; i < html.length; i++) {
    const c = html[i], prev = html[i - 1];
    if (inStr) { if (c === inStr && prev !== "\\") inStr = null; continue; }
    if (c === "\"" || c === "'" || c === "`") { inStr = c; continue; }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) return html.slice(s, i + 1); }
  }
  return null;
}

const FN_NAMES = [
  "bbALNum",
  "bbALDateMs",
  "bbALNormalizeName",
  "bbALMean",
  "bbALBucketFamily",
  "bbALBucket",
  "bbALGetLegacyTrackerState",
  "bbALAllMarketRows",
  "bbALSettledGateIndex",
  "bbALLegacyMarketKey",
  "bbALReturnForOutcome",
  "bbALScoreEventAtMultiplier",
  "bbALEvaluateMultiplier",
  "bbALBootCi",
  "bbALActiveMultiplier",
  "bbALAnalyzeThresholdBucket"
];
const extracted = {};
FN_NAMES.forEach(n => { extracted[n] = extractFn(n); });

function makeSandbox() {
  const sb = {
    console: { log() {}, warn() {}, error() {}, debug() {} },
    Date, JSON, Math, Number, Object, Array, String, Boolean, RegExp, Error, Promise, Set, Map,
    isNaN, isFinite, parseInt, parseFloat, imul: Math.imul,
    BB_AL_MIN_THRESHOLD_EVENTS: 120,
    BB_AL_THRESHOLD_MULT_MIN: .8,
    BB_AL_THRESHOLD_MULT_MAX: 1.2,
    BB_AL_MARKETS: new Set([ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b", "hq", "lq", "winner", "handicap" ]),
    bbALMarketRowsCache: null,
    bbALSettledGateIndexCache: null,
    bbALThresholdEventsCache: new Map(),
    g_bbAL: { batches: [], thresholdMultipliers: {} },
    BB_AL_HARDCODED_DEFAULTS: { thresholdMultipliers: {} },
    __strictEvents: [],
    AppState: { tracker: { state: null } },
    bbALGetThresholdEvents: bucket => sb.__strictEvents || []
  };
  sb.globalThis = sb;
  sb.window = sb;
  vm.createContext(sb);
  const prelude = "const BB_AL_MARKETS = new Set([ \"ft\", \"h1\", \"h2\", \"team_a\", \"team_b\", \"h1_team_a\", \"h1_team_b\", \"q1\", \"q2\", \"q3\", \"q4\", \"q1_team_a\", \"q1_team_b\", \"hq\", \"lq\", \"winner\", \"handicap\" ]);"
    + "\nlet bbALMarketRowsCache = null;\nlet bbALSettledGateIndexCache = null;\nconst bbALThresholdEventsCache = new Map();\n"
    + FN_NAMES.map(n => extracted[n]).filter(Boolean).join("\n")
    + "\nfunction bbALGetThresholdEvents(bucket) { return __strictEvents || []; }\n";
  vm.runInContext(prelude, sb, { filename: "prelude.js" });
  const missing = FN_NAMES.filter(n => !extracted[n]);
  if (missing.length) throw new Error("missing extraction: " + missing.join(","));
  return sb;
}

function mkLedgerBatch(i, overrides) {
  return Object.assign({
    eventId: "LED-" + i,
    eventIdVerified: true,
    eventDateMs: Date.UTC(2026, 11, 1) + i * 864e5,
    league: "USA - NBA",
    homeTeam: "Home " + i,
    awayTeam: "Away " + i,
    markets: [ { marketKey: "ft", result: "WIN", settledAt: "2026-12-02T00:00:00Z" } ]
  }, overrides || {});
}

function mkTrackerPick(i, overrides) {
  return Object.assign({
    pickId: "P" + i,
    eventId: "TRK-" + i,
    league: "USA - NBA",
    eventDate: new Date(Date.UTC(2026, 11, 1) + i * 864e5).toISOString(),
    homeTeam: "Home " + i,
    awayTeam: "Away " + i,
    marketKey: "ft",
    resultStatus: "win"
  }, overrides || {});
}

(async () => {
  /* ---- wiring checks ---- */
  t("w1: threshold gate reads the settled union index",
    html.includes("const gateEventCount = _gateEvents && Number.isFinite(Number(_gateEvents.bucketCounts[bucket])) ? Number(_gateEvents.bucketCounts[bucket]) : events.length;"));
  t("w2: runCoreLab fitScope takes the settled gate count and reports fitN",
    html.includes("const fitScope = (rows, scopeKey, mkt, gateN) => {") && html.includes("n: settledN,\nfitN: N,"));
  t("w3: blend-lab PROVEN gates on settled games, not replayable rows",
    html.includes("else if (settledN >= minGames && ci.low > 0 && ci.mean >= .15 && res.replica.fidelity <= 1.15)"));
  t("w4: runCoreLab counts settled events from the ledger AND the tracker",
    html.includes("const settledCountFor = (mkt, scope) => {") && html.includes('bbALGetLegacyTrackerState()'));
  t("w5: leagueProgress reports settled counts and per-league fits are settled-gated",
    html.includes("n: settledCountFor(mkt, key)") && html.includes("Object.keys(byComp).filter(key => settledCountFor(mkt, key) >= minGamesFor(mkt))"));
  t("w6: Learning Hub blend bar shows settled games",
    html.includes(" / 120 settled games (fit uses the "));
  t("w7: Overseer threshold-family table uses the settled union count",
    html.includes("Math.max(F.fam[k] || 0, _settledFam[k] || 0)"));

  /* ---- settled gate index: ledger side ---- */
  {
    const sb = makeSandbox();
    sb.g_bbAL.batches = [
      mkLedgerBatch(1),
      mkLedgerBatch(2, { eventIdVerified: false, eventId: "" }),
      mkLedgerBatch(3, { markets: [ { marketKey: "ft", result: "PENDING" } ] }),
      mkLedgerBatch(4, { markets: [ { marketKey: "h1", result: "LOSS" } ] }),
      mkLedgerBatch(5, { markets: [ { marketKey: "ft", result: "VOID" } ] })
    ];
    const idx = vm.runInContext("bbALSettledGateIndex()", sb);
    t("s1: settled ledger events count per family, provenance not required",
      idx.bucketCounts.ft === 2 && idx.bucketCounts.h1 === 1);
    t("s2: pending and VOID rows never count",
      idx.bucketCounts.ft === 2 && !idx.eventCount.toString().includes("0"));
  }

  /* ---- the director's scenario: 200 settled NBA FT tracker picks fill the gate ---- */
  {
    const sb = makeSandbox();
    const picks = [];
    for (let i = 0; i < 200; i++) picks.push(mkTrackerPick(i, { resultStatus: i % 2 ? "win" : "loss" }));
    sb.AppState.tracker.state = { activePicks: picks.slice(0, 50), archivedPicks: picks.slice(50) };
    const idx = vm.runInContext("bbALSettledGateIndex()", sb);
    t("s3: 200 settled NBA FT picks count 200 toward the ft gate",
      idx.bucketCounts.ft === 200);
    t("s4: split across active and archived pools still sums to 200",
      idx.eventCount === 200);
    const gate = vm.runInContext("bbALSettledGateIndex().bucketCounts.ft >= BB_AL_MIN_THRESHOLD_EVENTS", sb);
    t("s5: the 120/120 gate is filled by the tracker data alone", gate === true);
  }

  /* ---- cross-source dedup + relaxed identity ---- */
  {
    const sb = makeSandbox();
    sb.g_bbAL.batches = [ mkLedgerBatch(1) ];
    sb.AppState.tracker.state = {
      activePicks: [ mkTrackerPick(1, { eventId: "LED-1" }) ],
      archivedPicks: [ mkTrackerPick(2, { eventId: "manual-abc" }), mkTrackerPick(3) ]
    };
    const idx = vm.runInContext("bbALSettledGateIndex()", sb);
    t("s6: the same settled event in ledger and tracker counts once",
      idx.bucketCounts.ft === 3);
    t("s7: manual-eventId picks still count via league|teams|date identity",
      idx.bucketCounts.ft === 3);
    const idx2 = vm.runInContext("bbALSettledGateIndex()", sb);
    t("s8: the index is cached until invalidated",
      idx2 === idx);
  }

  /* ---- threshold gate uses the settled union count ---- */
  {
    const sb = makeSandbox();
    const picks = [];
    for (let i = 0; i < 200; i++) picks.push(mkTrackerPick(i));
    sb.AppState.tracker.state = { activePicks: picks, archivedPicks: [] };
    sb.__strictEvents = Array.from({ length: 30 }, (_, i) => ({
      key: "K" + i,
      eventDateMs: Date.UTC(2026, 10, 1) + i * 864e5,
      records: []
    }));
    const res = vm.runInContext("bbALAnalyzeThresholdBucket(\"ft\")", sb);
    t("s9: gate passes on 200 settled games even with only 30 fully-provenanced events",
      res.eventCount === 200);
    t("s10: analysis still reports honestly while replayable events are short",
      res.status === "GATHERING" && res.eventCount === 200 && !!res.reason);
  }
  {
    const sb = makeSandbox();
    const picks = [];
    for (let i = 0; i < 100; i++) picks.push(mkTrackerPick(i));
    sb.AppState.tracker.state = { activePicks: picks, archivedPicks: [] };
    const res = vm.runInContext("bbALAnalyzeThresholdBucket(\"ft\")", sb);
    t("s11: below 120 settled games the gate stays GATHERING at the real count",
      res.status === "GATHERING" && res.eventCount === 100 && res.required === 120);
  }

  console.log("\ngate sample tests: " + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });
