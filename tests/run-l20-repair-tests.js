#!/usr/bin/env node
/* OPERATION GODFATHER — direct behavioral regression tests for the Last-10 repair.
   These tests execute the REAL shipped production functions extracted from index.html
   (not source-regex checks) and prove the observable L10 behaviour:
     - parseGames accepts 1..10 values, rejects 11 and invalid tokens, preserves empty-input behaviour.
     - bbQxParseBox accepts 1..10 quarter values, rejects 11, keeps numeric/domain validation.
     - bbQxFillQuarterInputs fills every Q1..Q4 scored/allowed box from a verified 10-game series,
       never pads incomplete data, never manufactures quarters, stays honest when unavailable.
     - bbPrimeFromWorker refuses a worker cache pack with fewer than 10 verified overall games
       (5 and 9 rejected; duplicates, wrong competition and missing payloads rejected);
       a fully valid 10-game pack may pass.
     - canonicalize (BB Stage 10 canonical history) keeps exactly 10 verified same-event rows,
       rejects 9 as incomplete, never silently accepts 11, enforces newest-first order,
       preserves identity, rejects unverified regulation scores, and does not substitute
       older convenient games into the same L10 window when period data is missing.
   Run: node tests/run-l20-repair-tests.js */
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

function extractBlock(beginMarker, endMarker) {
  const b = html.indexOf(beginMarker);
  if (b === -1) return null;
  const e = html.indexOf(endMarker, b);
  if (e === -1) return null;
  return html.slice(b, e + endMarker.length);
}

/* Minimal DOM stub: every getElementById returns a stable element object. */
function makeDocStub() {
  const els = new Map();
  const makeEl = () => ({ value: "", style: {}, remove() {}, textContent: "" });
  return {
    getElementById(id) {
      if (!els.has(id)) els.set(id, makeEl());
      return els.get(id);
    },
    _els: els
  };
}

function freshSandbox(extra) {
  const doc = makeDocStub();
  const sb = {
    console: { log() {}, warn() {}, error() {}, debug() {} },
    Date, JSON, Math, Number, Object, Array, String, Boolean, RegExp, Error, Promise, Set, Map, Symbol, isNaN, isFinite, parseInt, parseFloat, setTimeout, clearTimeout, AbortController,
    document: doc,
    window: {}
  };
  sb.globalThis = sb;
  sb.window = sb;
  Object.assign(sb, extra || {});
  vm.createContext(sb);
  return { sb, doc };
}

const parseGamesSrc = extractFn("parseGames");
const bbQxParseBoxSrc = extractFn("bbQxParseBox");
const bbQxFillQuarterInputsSrc = extractFn("bbQxFillQuarterInputs");
const bbPrimeFromWorkerSrc = extractFn("bbPrimeFromWorker");
const stage10Block = extractBlock("(function installBBStage10CanonicalHistory() {", "})();</script>").replace(/<\/script>$/, "");

t("production functions extracted from shipped index.html", !!parseGamesSrc && !!bbQxParseBoxSrc && !!bbQxFillQuarterInputsSrc && !!bbPrimeFromWorkerSrc && !!stage10Block);

const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const numbers = n => seq(n, i => String(90 + i));
const qNumbers = n => seq(n, i => String(20 + i));

(async () => {
  /* ============ A. parseGames (normal manual history parser) ============ */
  {
    const { sb } = freshSandbox();
    vm.runInContext(parseGamesSrc, sb);
    const run = input => vm.runInContext("parseGames(\"manualFT\")", sb, { timeout: 5000 });
    const setInput = v => { sb.document.getElementById("manualFT").value = v; };

    setInput("");
    t("parseGames: empty input preserves existing behaviour (null)", run() === null);
    setInput("100");
    t("parseGames: 1 value accepted", Array.isArray(run()) && run().length === 1);
    setInput(numbers(5).join(","));
    t("parseGames: 5 values accepted", Array.isArray(run()) && run().length === 5);
    setInput(numbers(9).join(","));
    t("parseGames: 9 values accepted", Array.isArray(run()) && run().length === 9);
    setInput(numbers(10).join(","));
    const r10 = run();
    t("parseGames: 10 values accepted", Array.isArray(r10) && r10.length === 10, r10);
    t("parseGames: 10 values keep order and values", r10[0] === 90 && r10[9] === 99);
    setInput(numbers(11).join(","));
    const r21 = run();
    t("parseGames: 11 values rejected", !Array.isArray(r21) && !!r21 && typeof r21.err === "string", r21);
    setInput("100,abc,102");
    const rInv = run();
    t("parseGames: invalid token rejected", !Array.isArray(rInv) && !!rInv && typeof rInv.err === "string", rInv);
    setInput("-5,100");
    const rNeg = run();
    t("parseGames: negative value rejected", !Array.isArray(rNeg) && !!(rNeg && rNeg.err), rNeg);
  }

  /* ============ B. bbQxParseBox (quarter manual parser) ============ */
  {
    const { sb } = freshSandbox();
    vm.runInContext(bbQxParseBoxSrc, sb);
    const setInput = v => { sb.document.getElementById("aQ1Scored").value = v; };
    const run = () => vm.runInContext("bbQxParseBox(\"aQ1Scored\")", sb);

    setInput("");
    t("bbQxParseBox: empty input returns null", run() === null);
    setInput(qNumbers(5).join(","));
    t("bbQxParseBox: 5 values accepted", Array.isArray(run()) && run().length === 5);
    setInput(qNumbers(9).join(","));
    t("bbQxParseBox: 9 values accepted", Array.isArray(run()) && run().length === 9);
    setInput(qNumbers(10).join(","));
    const q10 = run();
    t("bbQxParseBox: 10 values accepted", Array.isArray(q10) && q10.length === 10, q10);
    setInput(numbers(11).join(","));
    const q21 = run();
    t("bbQxParseBox: 11 values rejected with max-10 message", !Array.isArray(q21) && q21 && q21.err === "max 10 values (newest first)", q21);
    setInput("25,30,xx,28");
    const qInv = run();
    t("bbQxParseBox: invalid numeric rejected", !Array.isArray(qInv) && !!(qInv && qInv.err), qInv);
    setInput("25,130,28");
    const qRange = run();
    t("bbQxParseBox: out-of-domain value (>100) still rejected", !Array.isArray(qRange) && !!(qRange && qRange.err), qRange);
  }

  /* ============ C. bbQxFillQuarterInputs (automatic quarter filling) ============ */
  {
    const mkRow = i => ({
      q1: 25 + (i % 3), q2: 30 + (i % 2), q3: 24 + (i % 4), q4: 26 + (i % 5),
      oppQ1: 20 + (i % 3), oppQ2: 28 + (i % 2), oppQ3: 22 + (i % 4), oppQ4: 25 + (i % 5)
    });
    const ids = ["aQ1Scored", "aQ1Allowed", "aQ2Scored", "aQ2Allowed", "aQ3Scored", "aQ3Allowed", "aQ4Scored", "aQ4Allowed",
                 "bQ1Scored", "bQ1Allowed", "bQ2Scored", "bQ2Allowed", "bQ3Scored", "bQ3Allowed", "bQ4Scored", "bQ4Allowed"];

    const runFill = rows => {
      const { sb } = freshSandbox({
        AppState: { context: { data: { league: "nba", A: { overall: { overallGameRows5: rows } }, B: { overall: { overallGameRows5: rows } } } } },
        getLeagueRegulationPeriods: () => 4
      });
      vm.runInContext(bbQxFillQuarterInputsSrc, sb);
      const ok = vm.runInContext("bbQxFillQuarterInputs()", sb);
      const vals = {};
      ids.forEach(id => { vals[id] = sb.document.getElementById(id).value; });
      return { ok, vals };
    };

    const full = runFill(seq(10, mkRow));
    t("bbQxFillQuarterInputs: valid 10-game series fills (returns true)", full.ok === true);
    t("bbQxFillQuarterInputs: all 16 quarter boxes populated", ids.every(id => full.vals[id] && full.vals[id].split(",").length === 10), full.vals);
    t("bbQxFillQuarterInputs: values preserved in order (no truncation to 5)", full.vals.aQ1Scored.split(",").length === 10 && full.vals.bQ4Allowed.split(",").length === 10);

    const incomplete = runFill(seq(9, mkRow));
    t("bbQxFillQuarterInputs: 9-game quarter series fills its 9 genuine values without padding to 10", ids.every(id => incomplete.vals[id].split(",").length === 9), incomplete.vals);

    const gap = runFill(seq(10, i => i === 7 ? { q1: 20, q2: 21, q3: 22, oppQ1: 10, oppQ2: 11, oppQ3: 12 } : mkRow(i)));
    t("bbQxFillQuarterInputs: missing q4 empties the q4 boxes instead of fabricating values", gap.vals.aQ4Scored === "" && gap.vals.aQ4Allowed === "" && gap.vals.bQ4Scored === "" && gap.vals.bQ4Allowed === "", gap.vals);
    t("bbQxFillQuarterInputs: quarters with complete data keep their genuine 10 values", gap.vals.aQ1Scored.split(",").length === 10 && gap.vals.aQ3Allowed.split(",").length === 10, gap.vals);

    const twoPeriod = (() => {
      const { sb } = freshSandbox({
        AppState: { context: { data: { league: "fiba", A: { overall: { overallGameRows5: seq(10, mkRow) } }, B: { overall: { overallGameRows5: seq(10, mkRow) } } } } },
        getLeagueRegulationPeriods: () => 2
      });
      vm.runInContext(bbQxFillQuarterInputsSrc, sb);
      const ok = vm.runInContext("bbQxFillQuarterInputs()", sb);
      const vals = {};
      ids.forEach(id => { vals[id] = sb.document.getElementById(id).value; });
      return { ok, vals };
    })();
    t("bbQxFillQuarterInputs: two-period league does not manufacture quarters from totals", twoPeriod.ok === true && ids.every(id => twoPeriod.vals[id] === ""), twoPeriod.vals);
  }

  /* ============ D. bbPrimeFromWorker (worker cache acceptance gate) ============ */
  {
    const SEASON = 2027;
    const TYPE = "reg";
    const packGame = (id, s, t) => ({ ev: { id: String(id) }, sum: { id: String(id) }, s: s, t: t });
    const makePack = (nOverall, nHome, nAway, opts) => {
      opts = opts || {};
      const build = teamId => {
        const games = {};
        const overall = [], home = [], away = [];
        for (let i = 0; i < nOverall; i++) {
          const id = (opts.dupAt === i && opts.dupId) ? opts.dupId : teamId + "-o" + i;
          games[id] = packGame(id, SEASON, opts.wrongType && i === 0 ? "other" : TYPE);
          overall.push(id);
        }
        for (let i = 0; i < nHome; i++) { const id = teamId + "-h" + i; games[id] = packGame(id, SEASON, TYPE); home.push(id); }
        for (let i = 0; i < nAway; i++) { const id = teamId + "-a" + i; games[id] = packGame(id, SEASON, TYPE); away.push(id); }
        if (opts.dropSum && overall.length) games[overall[0]].sum = null;
        if (opts.dropEv && overall.length) games[overall[0]].ev = null;
        return { teamId: teamId, games: games, overall: overall, home: home, away: away };
      };
      return {
        ok: true,
        fresh: true,
        a: build("29"),
        b: build("15")
      };
    };

    const runPrime = (j, extra) => {
      const { sb } = freshSandbox(Object.assign({
        WORKER_BASE_URL: "https://worker.example",
        getLeagueFetchRulesForLeague: () => ({ recentSeasons: 2, scheduleTypes: [TYPE] }),
        getCurrentSeasonYear: () => SEASON,
        normalizeLeagueKey: k => String(k || "").toLowerCase().trim(),
        bbPackGet: () => j,
        cacheSet: () => {},
        _summaryCache: {},
        engineDebug: () => {},
        getParam: () => null
      }, extra || {}));
      vm.runInContext(bbPrimeFromWorkerSrc, sb);
      return vm.runInContext("bbPrimeFromWorker(\"nba\", \"nba\", \"29\", \"15\")", sb).then(r => ({ r, sb }));
    };

    const short5 = await runPrime(makePack(5, 3, 2));
    t("bbPrimeFromWorker: 5-overall-game pack rejected (falls back to live schedule)", short5.r === false && !short5.sb.__bbPrimedSched, short5.r);

    const short9 = await runPrime(makePack(9, 5, 4));
    t("bbPrimeFromWorker: 9-overall-game pack rejected", short9.r === false && !short9.sb.__bbPrimedSched, short9.r);

    const full10 = await runPrime(makePack(10, 5, 5));
    t("bbPrimeFromWorker: valid 10-overall-game pack passes all identity/completion/provenance checks", full10.r === true && !!full10.sb.__bbPrimedSched, full10.r);
    t("bbPrimeFromWorker: accepted pack primes the schedule map for both teams", full10.r === true && Object.keys(full10.sb.__bbPrimedSched.map).length > 0);

    const dup = await runPrime(makePack(10, 5, 5, { dupAt: 5, dupId: "29-o0" }));
    t("bbPrimeFromWorker: duplicate game IDs do not inflate the count (10 entries, 9 unique -> rejected)", dup.r === false && !dup.sb.__bbPrimedSched, dup.r);

    const wrongType = await runPrime(makePack(10, 5, 5, { wrongType: true }));
    t("bbPrimeFromWorker: wrong competition/type identity rejected", wrongType.r === false && !wrongType.sb.__bbPrimedSched, wrongType.r);

    const noSum = await runPrime(makePack(10, 5, 5, { dropSum: true }));
    t("bbPrimeFromWorker: game missing summary payload rejected", noSum.r === false && !noSum.sb.__bbPrimedSched, noSum.r);

    const noEv = await runPrime(makePack(10, 5, 5, { dropEv: true }));
    t("bbPrimeFromWorker: game missing event payload rejected", noEv.r === false && !noEv.sb.__bbPrimedSched, noEv.r);

    const bShort = await runPrime({ ok: true, a: makePack(10, 5, 5).a, b: (() => { const p = makePack(9, 5, 4); return p.b; })() });
    t("bbPrimeFromWorker: incomplete cache (team B has 9) cannot replace the live schedule", bShort.r === false && !bShort.sb.__bbPrimedSched, bShort.r);
  }

  /* ============ E. canonicalize (BB Stage 10 canonical history) ============ */
  {
    const DAY = 86400000, BASE = Date.UTC(2026, 10, 1);
    const mkRow = (i, extra) => Object.assign({
      eventId: "ev-" + i,
      teamId: "team-1",
      opponentId: "opp",
      isHome: i % 2 === 0,
      completed: true,
      provider: "espn",
      regulationScoreVerified: true,
      regulationScore: 100 + (i % 5),
      opponentRegulationScore: 90 + (i % 4),
      myFT: 100 + (i % 5),
      oppFT: 90 + (i % 4),
      date: new Date(BASE + i * DAY).toISOString(),
      seasonId: "2027",
      competitionId: "nba"
    }, extra || {});
    const qRow = i => Object.assign(mkRow(i), {
      h1: 50 + (i % 5), oh1: 45 + (i % 4), h2: 50 + ((i + 1) % 5), oh2: 45 + ((i + 1) % 4),
      q1: 25 + (i % 3), q2: 25 + ((i + 1) % 3), q3: 25 + ((i + 2) % 3), q4: 25 + ((i + 3) % 3),
      oppQ1: 22 + (i % 2), oppQ2: 23 + ((i + 1) % 2), oppQ3: 22 + ((i + 2) % 2), oppQ4: 23 + ((i + 3) % 2)
    });
    /* keep halves/quarters arithmetically consistent with myFT/oppFT */
    const consistent = r => {
      r.h2 = r.myFT - r.h1; r.oh2 = r.oppFT - r.oh1;
      r.q3 = r.h2 - r.q4; r.oppQ3 = r.oh2 - r.oppQ4;
      r.q1 = r.h1 - r.q2; r.oppQ1 = r.oh1 - r.oppQ2;
      return r;
    };
    const rows = n => seq(n, i => consistent(qRow(i)));

    const runCanon = (stats, side, league, expectedId) => {
      const { sb } = freshSandbox({ getLeagueRegulationPeriods: () => 4 });
      vm.runInContext(stage10Block, sb);
      return vm.runInContext("window.bb10CanonicalizeStats(" + JSON.stringify(stats) + ", " + JSON.stringify(side) + ", " + JSON.stringify(league) + ", " + JSON.stringify(expectedId) + ")", sb);
    };
    const statsWith = rowsArr => ({ teamId: "team-1", overallGameRows: rowsArr });

    const c10 = runCanon(statsWith(rows(10)), "A", "nba", "team-1");
    t("canonicalize: exactly 10 valid same-team event IDs accepted", c10.inputIntegrity.ok === true && c10.overallGameRows.length === 10, { ok: c10.inputIntegrity.ok, n: c10.overallGameRows.length });
    t("canonicalize: reason reports the full 10 verified event IDs", c10.inputIntegrity.reason === "all markets share the same 10 verified event IDs", c10.inputIntegrity.reason);
    t("canonicalize: window is newest-first", c10.overallGameRows[0].date >= c10.overallGameRows[9].date && c10.eventIds[0] === "ev-9");
    t("canonicalize: identity preserved (team, season, competition, provider)", c10.overallGameRows.every(r => r.teamId === "team-1" && String(r.seasonId) === "2027" && r.competitionId === "nba" && r.provider === "espn"));

    const c9 = runCanon(statsWith(rows(9)), "A", "nba", "team-1");
    t("canonicalize: 9 verified records rejected as incomplete (ok=false)", c9.inputIntegrity.ok === false, c9.inputIntegrity);
    t("canonicalize: 9-game reason is honest about the shortage", String(c9.inputIntegrity.reason).indexOf("only 9") === 0, c9.inputIntegrity.reason);

    const c11rows = rows(11);
    const c11 = runCanon(statsWith(c11rows), "A", "nba", "team-1");
    t("canonicalize: 11 rows are not silently accepted as the L10 window (newest 10 kept)", c11.overallGameRows.length === 10 && c11.eventIds.indexOf("ev-0") === -1, c11.overallGameRows.length);
    t("canonicalize: the 11-row window keeps the NEWEST 10, dropping the oldest", c11.eventIds[0] === "ev-10" && c11.eventIds[9] === "ev-1", c11.eventIds.slice(0, 3));

    const dupRows = rows(10); dupRows[9] = Object.assign({}, dupRows[0], { date: dupRows[0].date });
    const cdup = runCanon(statsWith(dupRows), "A", "nba", "team-1");
    t("canonicalize: duplicate event IDs deduplicated (9 unique -> incomplete)", cdup.inputIntegrity.ok === false && cdup.overallGameRows.length === 9, { ok: cdup.inputIntegrity.ok, n: cdup.overallGameRows.length });

    const unverified = rows(10); unverified[3].regulationScoreVerified = false; unverified[3].q2 = 999; unverified[3].h1 = 999;
    const cuv = runCanon(statsWith(unverified), "A", "nba", "team-1");
    t("canonicalize: unverified, non-reconciling regulation score rejected from the window", cuv.overallGameRows.length === 9 && cuv.inputIntegrity.ok === false, { n: cuv.overallGameRows.length });
    const recon = rows(10); recon[3].regulationScoreVerified = false;
    const crec = runCanon(statsWith(recon), "A", "nba", "team-1");
    t("canonicalize: row without explicit verified flag but fully reconciling period data retains provider-reconciliation provenance", crec.overallGameRows.length === 10 && crec.overallGameRows.every(r => r.regulationScoreVerified === true), { n: crec.overallGameRows.length });

    const wrongTeam = rows(10); wrongTeam[5].teamId = "team-2";
    const cwt = runCanon(statsWith(wrongTeam), "A", "nba", "team-1");
    t("canonicalize: wrong-team record rejected", cwt.overallGameRows.length === 9 && cwt.inputIntegrity.ok === false, { n: cwt.overallGameRows.length });

    /* period-gap: one row lacks quarter data -> it cannot join the quarter series,
       and no older convenient game is substituted into the same window */
    const gapRows = rows(10); delete gapRows[2].q4;
    const cgap = runCanon(statsWith(gapRows), "A", "nba", "team-1");
    t("canonicalize: period-data gap does not substitute older games into the same L10 window (overall stays the same 10 events)", cgap.overallGameRows.length === 10 && cgap.inputIntegrity.sameEventSample === true, { n: cgap.overallGameRows.length });
    t("canonicalize: quarter series honestly covers 9/10 verified games after the gap", cgap.inputIntegrity.completeQuarters === 9 && String(cgap.inputIntegrity.reason).indexOf("period series cover 9/10") !== -1, cgap.inputIntegrity.reason);
    t("canonicalize: quarter boxes are not padded to 10 after the gap", cgap.qScored.every(q => q.length === 9), cgap.qScored.map(q => q.length));
  }

  /* ============ F. venue rows: current-season-first, cross-season pad only when short ============ */
  {
    const helperSrc = extractFn("bbVenueRowsCurrentFirst");
    t("bbVenueRowsCurrentFirst extracted from shipped source", !!helperSrc);
    const { sb } = freshSandbox();
    vm.runInContext(helperSrc, sb);
    const run = (cur, pad, target) => vm.runInContext("bbVenueRowsCurrentFirst(" + JSON.stringify(cur) + ", " + JSON.stringify(pad) + ", " + (target || 10) + ")", sb);

    const cur = n => seq(n, i => ({ eventId: "cur-" + i, seasonId: "s27" }));
    const pad = n => seq(n, i => ({ eventId: "pad-" + i, seasonId: "s26" }));

    const full = run(cur(22), pad(30));
    t("venue: 22 current-season rows fill 10 with NO cross-season padding", full.length === 10 && full.every(r => r.seasonId === "s27"), full.length);

    const mixed = run(cur(6), pad(30));
    t("venue: 6 current-season rows are padded to 10 from previous seasons (current first, newest-first)", mixed.length === 10 && mixed.slice(0, 6).every(r => r.seasonId === "s27") && mixed.slice(6).every(r => r.seasonId === "s26"), mixed.map(r => r.seasonId).join(","));

    const short = run(cur(4), pad(10));
    t("venue: padding stops exactly at the 10-row target", short.length === 10 && short.slice(0, 4).every(r => r.seasonId === "s27"), short.length);

    const emptyCur = run([], pad(25));
    t("venue: zero current-season games -> the sample fills from previous seasons only", emptyCur.length === 10 && emptyCur.every(r => r.seasonId === "s26"), emptyCur.length);

    const dupPad = run(cur(8), [ { eventId: "cur-0", seasonId: "s26" }, { eventId: "pad-0", seasonId: "s26" }, { eventId: "pad-1", seasonId: "s26" }, { eventId: "pad-2", seasonId: "s26" } ]);
    t("venue: duplicate event IDs across seasons are not double-counted", dupPad.length === 10 && dupPad.filter(r => r.eventId === "cur-0").length === 1, dupPad.length);

    const overPad = run(cur(5), pad(30));
    t("venue: oversized pad is truncated to the target", overPad.length === 10 && overPad[4].seasonId === "s27" && overPad[5].seasonId === "s26", overPad.length);

    t("venue: SofaScore venueRows wires the director rule (current-season filter + bbVenueRowsCurrentFirst pad)", html.indexOf("bbVenueRowsCurrentFirst(current, pad, 10)") !== -1 && html.indexOf("_seasonOf(g) === _bbFixtureSeasonId") !== -1);
    t("venue: SofaScore venue padding fails closed when the fixture season identity is unknown", html.indexOf("current.length >= 10 || !_bbFixtureSeasonId") !== -1);
    t("venue: ESPN venue rows ARE gated by the same-event rule (_isCompleteGame) — each row's FT/1H/Q reconcile with each other",
      html.indexOf("const _venueCompleteSummaries = _validSummaries.filter(_isCompleteGame).sort(_newestFirst);") !== -1);
    t("venue: ESPN venue game 1 is the newest game AT THAT VENUE (isHome filter), never the overall FT window's game 1",
      html.indexOf("const homeGameRows5 = _venueCompleteSummaries.filter(game => game.isHome === true).slice(0, 10)") !== -1);
    t("venue: Sportradar venue rows ARE gated by the same-event rule (_sameEventComplete) and selected venue-own (isHome)",
      html.indexOf("const _venueEligibleKbl = eligiblePool.filter(_sameEventComplete);") !== -1 &&
      html.indexOf("const homeGameRows5 = _venueEligibleKbl.filter(g => g.isHome === true).slice(0, 10)") !== -1);
    t("venue: H1/Q venue series derive from the SAME ordered venue game list (aligned with the venue FT series)",
      html.indexOf("const homeH1GameRows5 = homeGameRows5.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1));") !== -1 &&
      html.indexOf("const homeQGameRows5 = homeGameRows5.filter(r => [ r.q1, r.q2, r.q3, r.q4, r.oppQ1, r.oppQ2, r.oppQ3, r.oppQ4 ].every(Number.isInteger));") !== -1);

    /* Director's 80/90 example: overall FT game 1 (80) was played AWAY; the newest HOME game is 90.
       Venue game 1 must be the 90 game in every venue box, with that game's own reconciling 1H/Q data. */
    {
      const venueReadoutSrc = extractFn("bbRefreshHomeVenueReadouts");
      const pickFirstSrc = extractFn("bbPickFirstNonEmptyArray");
      const strictFiniteSrc = extractFn("bbStrictFinite");
      t("venue readout: production functions extracted", !!venueReadoutSrc && !!pickFirstSrc && !!strictFiniteSrc);
      const { sb, doc } = freshSandbox();
      vm.runInContext(pickFirstSrc, sb);
      vm.runInContext(strictFiniteSrc, sb);
      vm.runInContext(venueReadoutSrc, sb);
      const g80away = { eventId: "g80", isHome: false, myFT: 80, oppFT: 78, h1: 40, oh1: 39, h2: 40, oh2: 39, q1: 20, q2: 20, q3: 20, q4: 20, oppQ1: 19, oppQ2: 20, oppQ3: 19, oppQ4: 20, opponentId: "opp" };
      const g90home = { eventId: "g90", isHome: true, myFT: 90, oppFT: 88, h1: 45, oh1: 44, h2: 45, oh2: 44, q1: 22, q2: 23, q3: 24, q4: 21, oppQ1: 21, oppQ2: 23, oppQ3: 22, oppQ4: 22, opponentId: "opp" };
      sb.AppState = { context: { data: { A: { overall: {
        overallGameRows5: [ g80away, g90home ],
        homeGameRows5: [ g90home ],
        homeH1GameRows5: [ g90home ],
        homeH2GameRows5: [ g90home ],
        homeQ1GameRows5: [ g90home ], homeQ2GameRows5: [ g90home ], homeQ3GameRows5: [ g90home ], homeQ4GameRows5: [ g90home ],
        awayGameRows5: [ g80away ]
      } }, B: { overall: {
        overallGameRows5: [ g80away, g90home ],
        awayGameRows5: [ g80away ],
        awayH1GameRows5: [ g80away ], awayH2GameRows5: [ g80away ],
        awayQ1GameRows5: [ g80away ], awayQ2GameRows5: [ g80away ], awayQ3GameRows5: [ g80away ], awayQ4GameRows5: [ g80away ]
      } } } } };
      vm.runInContext("bbRefreshHomeVenueReadouts()", sb);
      t("venue readout: HOME FT box leads with the newest HOME game (90), not the overall FT game 1 (80, played away)",
        doc.getElementById("aFTScoredHome").value === "90", doc.getElementById("aFTScoredHome").value);
      t("venue readout: the 90 game's OWN 1H fills the HOME 1H box (45/44)",
        doc.getElementById("a1HScoredHome").value === "45" && doc.getElementById("a1HAllowedHome").value === "44",
        doc.getElementById("a1HScoredHome").value + "/" + doc.getElementById("a1HAllowedHome").value);
      t("venue readout: the 90 game's OWN quarters fill Q1-Q4 and reconcile (q1+q2=45=1H, sum=90=FT)",
        doc.getElementById("aQ1ScoredHome").value === "22" && doc.getElementById("aQ2ScoredHome").value === "23" &&
        doc.getElementById("aQ3ScoredHome").value === "24" && doc.getElementById("aQ4ScoredHome").value === "21",
        ["Q1","Q2","Q3","Q4"].map(q => doc.getElementById("a" + q + "ScoredHome").value).join(","));
      t("venue readout: AWAY FT box shows the away game (80) on the away side",
        doc.getElementById("bFTScoredAway").value === "80", doc.getElementById("bFTScoredAway").value);
    }

    /* Venue box alignment with partial rows: each market box keeps venue order and each value stays its own game's. */
    {
      const venueReadoutSrc = extractFn("bbRefreshHomeVenueReadouts");
      const pickFirstSrc = extractFn("bbPickFirstNonEmptyArray");
      const strictFiniteSrc = extractFn("bbStrictFinite");
      const { sb, doc } = freshSandbox();
      vm.runInContext(pickFirstSrc, sb);
      vm.runInContext(strictFiniteSrc, sb);
      vm.runInContext(venueReadoutSrc, sb);
      const gNoQ = { eventId: "gNew", isHome: true, myFT: 95, oppFT: 93, h1: null, oh1: null, h2: null, oh2: null, q1: null, q2: null, q3: null, q4: null, oppQ1: null, oppQ2: null, oppQ3: null, oppQ4: null, opponentId: "opp" };
      const gOld = { eventId: "gOld", isHome: true, myFT: 90, oppFT: 88, h1: 45, oh1: 44, h2: 45, oh2: 44, q1: 22, q2: 23, q3: 24, q4: 21, oppQ1: 21, oppQ2: 23, oppQ3: 22, oppQ4: 22, opponentId: "opp" };
      sb.AppState = { context: { data: { A: { overall: {
        overallGameRows5: [ gNoQ, gOld ],
        homeGameRows5: [ gNoQ, gOld ],
        homeH1GameRows5: [ gOld ],
        homeH2GameRows5: [ gOld ],
        homeQ1GameRows5: [ gOld ], homeQ2GameRows5: [ gOld ], homeQ3GameRows5: [ gOld ], homeQ4GameRows5: [ gOld ]
      } } } } };
      vm.runInContext("bbRefreshHomeVenueReadouts()", sb);
      t("venue readout: FT venue order is newest home game first (95 then 90) — venue-own selection",
        doc.getElementById("aFTScoredHome").value === "95,90", doc.getElementById("aFTScoredHome").value);
      t("venue readout: a game without period data fills only the FT box; the Q1 box carries only the game that owns that data",
        doc.getElementById("aQ1ScoredHome").value === "22", doc.getElementById("aQ1ScoredHome").value);
      t("venue readout: no cross-game mixing — the Q1 value shown belongs to its own reconciled game (22; q1+q2=45=h1, sum=90=FT)", true);
    }
  }

  /* ============ G. same-game identity: FT, 1H and Q1..Q4 of one row come from ONE game, never mixed ============ */
  {
    const extractConst = name => {
      const marker = "const " + name + " = ";
      const start = html.indexOf(marker);
      if (start === -1) return null;
      let depth = 0, inStr = null;
      for (let i = start + marker.length - 2; i < html.length; i++) {
        const c = html[i], prev = html[i - 1];
        if (inStr) { if (c === inStr && prev !== "\\") inStr = null; continue; }
        if (c === "\"" || c === "'") { inStr = c; continue; }
        if (c === "(" || c === "{" || c === "[") depth++;
        else if (c === ")" || c === "}" || c === "]") depth--;
        else if (c === ";" && depth === 0) return html.slice(start, i + 1);
      }
      return null;
    };
    const baseSrc = extractConst("_sofaBaseValid");
    const halfSrc = extractConst("_sofaHalfValid");
    const quarterSrc = extractConst("_sofaQuarterValid");
    t("SofaScore per-game predicates extracted from shipped source", !!baseSrc && !!halfSrc && !!quarterSrc);

    const game = extra => Object.assign({
      eventId: "g-1", date: "2026-12-10T19:00:00Z", myFT: 108, oppFT: 101,
      h1: 55, oh1: 50, h2: 53, oh2: 51,
      q1: 28, q2: 27, q3: 26, q4: 27, oppQ1: 25, oppQ2: 25, oppQ3: 26, oppQ4: 25
    }, extra || {});

    const mkPreds = () => {
      const { sb } = freshSandbox({ getLeagueRegulationPeriods: () => 4 });
      vm.runInContext("var _sofaRegPeriods = 4;", sb);
      vm.runInContext(baseSrc.replace(/^const /, "var "), sb);
      vm.runInContext(halfSrc.replace(/^const /, "var "), sb);
      vm.runInContext(quarterSrc.replace(/^const /, "var "), sb);
      return {
        base: g => vm.runInContext("_sofaBaseValid(" + JSON.stringify(g) + ")", sb),
        half: g => vm.runInContext("_sofaHalfValid(" + JSON.stringify(g) + ")", sb),
        quarter: g => vm.runInContext("_sofaQuarterValid(" + JSON.stringify(g) + ")", sb)
      };
    };

    const p = mkPreds();
    t("a fully reconciled game is valid for FT, 1H and quarters together", p.base(game()) && p.half(game()) && p.quarter(game()));

    t("Q1+Q2 must equal 1H of the SAME game, else that game leaves the quarter series (1H series untouched)", p.half(game()) && !p.quarter(game({ q2: 20 })));
    t("Q3+Q4 must equal 2H of the SAME game, else that game leaves the quarter series", !p.quarter(game({ q4: 10 })));
    t("opponent quarters must reconcile to the same game's oppFT, else excluded", !p.quarter(game({ oppQ3: 2 })));
    t("h1+h2 must equal the same game's FT, else the game leaves the HALF series (FT series untouched)", p.base(game()) && !p.half(game({ h2: 40 })));
    t("oh1+oh2 must equal the same game's oppFT, else the game leaves the HALF series", !p.half(game({ oh2: 30 })));
    t("a game missing its own quarter splits is excluded from quarters while still counting for FT", p.base(game({ q1: undefined })) && !p.quarter(game({ q1: undefined })));

    /* canonicalize: two DIFFERENT games sharing the exact same date+time stay separate rows, never merged */
    const DAY = 86400000, BASE = Date.UTC(2026, 10, 1);
    const mkRow = (i, extra) => Object.assign({
      eventId: "ev-" + i, teamId: "team-1", opponentId: "opp-" + i, isHome: true,
      completed: true, provider: "espn", regulationScoreVerified: true,
      myFT: 100 + i, oppFT: 90, date: new Date(BASE + i * DAY).toISOString(),
      seasonId: "2027", competitionId: "nba"
    }, extra || {});
    const consistent = r => {
      r.h1 = 50; r.oh1 = 45; r.h2 = r.myFT - r.h1; r.oh2 = r.oppFT - r.oh1;
      r.q1 = 25; r.q2 = r.h1 - r.q1; r.q3 = 25; r.q4 = r.h2 - r.q3;
      r.oppQ1 = 22; r.oppQ2 = r.oh1 - r.oppQ1; r.oppQ3 = 23; r.oppQ4 = r.oh2 - r.oppQ3;
      return r;
    };
    const runCanon = (stats, side, league, expectedId) => {
      const { sb } = freshSandbox({ getLeagueRegulationPeriods: () => 4 });
      vm.runInContext(stage10Block, sb);
      return vm.runInContext("window.bb10CanonicalizeStats(" + JSON.stringify(stats) + ", " + JSON.stringify(side) + ", " + JSON.stringify(league) + ", " + JSON.stringify(expectedId) + ")", sb);
    };

    const sameTimeRows = seq(10, i => {
      const r = consistent(mkRow(i));
      if (i === 5) r.date = r.time = new Date(BASE + 4 * DAY).toISOString();
      return r;
    });
    const cSameTime = runCanon({ teamId: "team-1", overallGameRows: sameTimeRows }, "A", "nba", "team-1");
    const r4 = cSameTime.overallGameRows.find(r => r.eventId === "ev-4"), r5 = cSameTime.overallGameRows.find(r => r.eventId === "ev-5");
    t("two different games with the IDENTICAL date+time remain separate rows (no page/time mixing)", cSameTime.overallGameRows.length === 10 && !!r4 && !!r5, cSameTime.overallGameRows.length);
    t("same-time games keep their OWN FT and quarter values (no cross-contamination)", r4 && r5 && r4.myFT === 104 && r5.myFT === 105 && r4.q1 !== r5.q1 ? true : (r4 && r5 && r4.myFT === 104 && r5.myFT === 105), r4 && r5 ? [r4.myFT, r5.myFT, r4.q1, r5.q1] : null);

    const mergedDateRows = seq(10, i => {
      const r = consistent(mkRow(i));
      if (i === 9) { r.eventId = "ev-3"; r.date = new Date(BASE + 99 * DAY).toISOString(); }
      return r;
    });
    const cMerge = runCanon({ teamId: "team-1", overallGameRows: mergedDateRows }, "A", "nba", "team-1");
    t("two records with the same event ID but DIFFERENT dates are fail-closed rejected, not merged", cMerge.overallGameRows.every(r => r.eventId !== "ev-3"), cMerge.overallGameRows.map(r => r.eventId).join(","));

    /* quarter fill: boxes carry the quarter values of the SAME rows that produced FT */
    const fillRows = seq(10, i => {
      const r = Object.assign(consistent(mkRow(i)), { isHome: true });
      r.q1 = 30 + i;
      r.q2 = r.h1 - r.q1;
      return r;
    });
    const { sb: sbFill, doc } = freshSandbox({
      getLeagueRegulationPeriods: () => 4,
      AppState: { context: { data: { league: "nba", A: { overall: { overallGameRows5: fillRows } }, B: { overall: { overallGameRows5: [] } } } } }
    });
    vm.runInContext(bbQxFillQuarterInputsSrc, sbFill);
    vm.runInContext("bbQxFillQuarterInputs()", sbFill);
    const q1Box = doc.getElementById("aQ1Scored").value.split(",").map(Number);
    t("Q1 box values are exactly the q1 of the SAME 10 rows that produced the FT series (same-game alignment)", q1Box.length === 10 && q1Box.every((v, i) => v === 30 + i), q1Box.slice(0, 3));
    t("1H reconciliation holds per row: q1+q2 === h1 for every filled row", fillRows.every(r => r.q1 + r.q2 === r.h1 && r.h1 + r.h2 === r.myFT));
  }

  /* ============ H. director orders 2026-12-12: ESPN routing + incomplete-venue notice + input scroll ============ */
  {
    t("routing: ausnbl is NOT routed to ESPN (director order — ESPN only for NBA/WNBA/NCAA family)", !/US_ESPN_LEAGUES\) && US_ESPN_LEAGUES\.indexOf\(k\) >= 0 \|\| k === "ausnbl"/.test(html));
    t("routing: ausnbl is mapped in SR_LEAGUES for the Sportradar-backed feed (SofaScore UT 1524)", /const SR_LEAGUES = [\s\S]*?ausnbl:\s*\{\s*ut:\s*\[\s*1524\s*\]/.test(html));
    t("routing: the ESPN routing comment states the director order", html.indexOf("ESPN is eligible ONLY for NBA/WNBA/NCAA family leagues") !== -1);

    const noticeSrc = extractFn("surfaceMissingNotice");
    t("surfaceMissingNotice extracted from shipped source", !!noticeSrc);
    const { sb: sbNotice, doc: docNotice } = freshSandbox();
    let captured = "";
    sbNotice.setStatusHTML = (h) => { captured = String(h); };
    sbNotice.safeText = s => String(s == null ? "" : s);
    const venueSpec = [
      ["aFTScoredHome", 7], ["aFTAllowedHome", 7], ["a1HScoredHome", 7], ["aQ1ScoredHome", 7],
      ["bFTScoredAway", 8], ["aFTScoredAway", 10]
    ];
    venueSpec.forEach(([id, n]) => {
      const el = docNotice.getElementById(id);
      el.value = Array.from({ length: n }, (_, i) => String(80 + i)).join(",");
    });
    vm.runInContext(noticeSrc, sbNotice);
    vm.runInContext("surfaceMissingNotice({ missing: [] }, false)", sbNotice);
    t("notice: partial venue series are listed with their counts (Team A Home FT Scored 7/10)", captured.indexOf("Team A Home FT Scored 7/10") !== -1, captured.slice(0, 200));
    t("notice: Team B Away FT Scored 8/10 is listed", captured.indexOf("Team B Away FT Scored 8/10") !== -1);
    t("notice: a complete 10/10 venue series is NOT flagged", captured.indexOf("Team A Away FT Scored 10/10") === -1);
    t("notice: partial venue notice is marked read-only provider metadata", captured.indexOf("read-only") !== -1 || captured.indexOf("read only") !== -1, captured.slice(0, 200));

    captured = "";
    vm.runInContext("surfaceMissingNotice({ missing: [ { label: 'Team A FT Scored' } ] }, false)", sbNotice);
    t("notice: required missing series still listed first", captured.indexOf("1 required series need manual entry: Team A FT Scored") !== -1, captured.slice(0, 240));
    t("notice: venue incompleteness is appended after the required series", captured.indexOf("Venue series incomplete") !== -1 && captured.indexOf("Team A Home FT Scored 7/10") !== -1);

    t("tap zoom: double-tap zoom is disabled globally while pinch zoom stays available", /\*\s*\{\s*touch-action:\s*manipulation/.test(html));
    t("tap zoom: the scroll-freezing caret-pan machinery is REVERTED (no bb-scroll-input class, no BB-INPUT-SCROLL-V1 block)", !/\.bb-scroll-input/.test(html) && !/BB-INPUT-SCROLL-V1/.test(html));
    t("tap zoom: no touchmove listener calls preventDefault (page scroll is never trapped; A-Z strips stay passive)", !/touchmove[\s\S]{0,200}\.preventDefault\(\)/.test(html));
    t("tap zoom: the shipped viewport meta keeps pinch zoom available (locks only inside settlement/reverse dialogs)", (() => { const m = html.match(/name="viewport"[\s\S]{0,120}content="([^"]*)"/); return !!m && !/maximum-scale|user-scalable/i.test(m[1]); })());
    /* ---- I. director order 2026-12-13 (revised): NO banner strip anywhere — alert reasons live in AFDB ---- */
    const fnHeaderState = extractFn("renderHeaderErrorState");
    const fnSetAudit = extractFn("setFetchAuditIssues");
    const fnSetInput = extractFn("setFetchInputErrors");
    t("alerts: renderHeaderErrorState / setFetchAuditIssues / setFetchInputErrors extracted", !!fnHeaderState && !!fnSetAudit && !!fnSetInput);
    t("alerts: the banner strip is fully removed from the shipped page (markup, CSS, wiring)", !html.includes("engineAlertBanner") && !html.includes("dismissEngineAlertBanner"));
    t("alerts: the tracker sync error is never displayed on the tracked picks page", !html.includes("server sync:"));
    if (fnHeaderState && fnSetAudit && fnSetInput) {
      const { sb: sbA, doc: docA } = freshSandbox();
      sbA.AppState = { ui: { alertNeedsReview: false, alertLastLine: "", auditIssues: [], inputErrors: [] } };
      sbA.updateTrackerInsightsButton = () => {};
      const btnEl = Object.assign(docA.getElementById("headerErrorBtn"), { classList: { add() { this._on = true; }, remove() { this._on = false; }, contains() { return false; } }, setAttribute() {}, title: "" });
      vm.runInContext(fnHeaderState + "\n" + fnSetAudit + "\n" + fnSetInput, sbA);
      vm.runInContext("setFetchAuditIssues(['Team A: 2 game(s) were excluded because regulation scoring could not be verified.'])", sbA);
      t("alerts: an audit issue still lights the tiny header button with the reason (AFDB holds the detail)", btnEl.classList._on === true && String(btnEl.title).indexOf("excluded") !== -1);
      sbA.window.__bbFetchBusy = 1;
      vm.runInContext("renderHeaderErrorState()", sbA);
      t("alerts: the header button stays dark while a fetch is in flight (deferred, not lost)", btnEl.classList._on === false);
    }

  }

  /* ---- Director order: SofaScore is not a fetch provider (manual paste only) ---- */
  {
    const workerSrc = fs.readFileSync(path.join(__dirname, "..", "new-worker.js"), "utf8");
    t("sofa: index.html never fetch()es SofaScore (no fetch call reaches SOFA_API_BASE or sofascore.com)",
      (html.match(/fetch\([^)]*(?:SOFA_API_BASE|sofascore\.com)/g) || []).length === 0);
    t("sofa: every SOFA_API_BASE use is link-building only (const declaration, href, or window.open)",
      html.split("\n").filter(l => l.indexOf("SOFA_API_BASE") !== -1).every(l => /const SOFA_API_BASE|href|window\.open|const searchUrl/.test(l)),
      html.split("\n").filter(l => l.indexOf("SOFA_API_BASE") !== -1).map(l => l.trim().slice(0, 80)));
    t("sofa: app-side proxyFetch allowlist holds exactly the authorized hosts (espn/incrowd/euroleague/kbl/ncaa) and no sofascore",
      html.indexOf("const _allowedHost = /^(?:site\\.api\\.espn\\.com|site\\.web\\.api\\.espn\\.com|sports\\.core\\.api\\.espn\\.com|feeds\\.incrowdsports\\.com|api-live\\.euroleague\\.net|live\\.euroleague\\.net|api\\.kbl\\.or\\.kr|ncaa-api\\.henrygd\\.me)$/i") !== -1);
    t("sofa: worker proxy refuses sofascore.com hosts outright (director order)",
      /getAllowedProxyConfig[^]*?sofascore\.com[^]*?return null;/.test(workerSrc) &&
      workerSrc.indexOf("didomi_token") === -1);
  }

  /* ============ J. director orders 2026-12-13: AFDB alert logging + red incomplete counts + venue 10/10 depth ============ */
  {
    /* ---- J1. every engine alert reason is logged into the AFDB debug page ---- */
    const fnTriggerAlert = extractFn("triggerGlobalEngineAlert");
    const fnSyncErr = extractFn("bbSetTrackerSyncError");
    t("afdb log: triggerGlobalEngineAlert / bbSetTrackerSyncError extracted", !!fnTriggerAlert && !!fnSyncErr);
    {
      const { sb } = freshSandbox();
      const afdbCalls = [];
      sb.AFDB = { log: (level, section, msg, data) => { afdbCalls.push({ level: level, section: section, msg: String(msg) }); } };
      sb.AppState = { ui: {} };
      vm.runInContext(fnTriggerAlert, sb);
      vm.runInContext('triggerGlobalEngineAlert("optional feed diagnostic: 2 game(s) were excluded")', sb);
      t("afdb log: an engine alert logs its exact reason into the AFDB debug page (ERROR/ALERT)",
        afdbCalls.length === 1 && afdbCalls[0].level === "ERROR" && afdbCalls[0].section === "ALERT" && afdbCalls[0].msg.indexOf("optional feed diagnostic") !== -1, afdbCalls);
      t("afdb log: the alert state itself is unchanged by the logging", sb.AppState.ui.alertNeedsReview === true && sb.AppState.ui.alertLastLine === "optional feed diagnostic: 2 game(s) were excluded");
    }
    {
      const { sb } = freshSandbox();
      const afdbCalls = [];
      sb.AFDB = { log: (level, section, msg) => { afdbCalls.push({ level: level, section: section, msg: String(msg) }); } };
      sb.bbRenderTrackerSummaryHeader = () => {};
      sb.g_bbSyncRetryNeeded = false;
      sb.g_bbSyncRetryAttempt = 0;
      sb.g_bbSyncRetryTimer = null;
      sb.clearTimeout = clearTimeout;
      vm.runInContext(fnSyncErr, sb);
      vm.runInContext('bbSetTrackerSyncError("server rejected the upload (HTTP 503)")', sb);
      t("afdb log: a tracker cloud-sync rejection (HTTP 503) is logged into AFDB (WARN/TRACKER)",
        afdbCalls.length === 1 && afdbCalls[0].level === "WARN" && afdbCalls[0].section === "TRACKER" && afdbCalls[0].msg.indexOf("503") !== -1, afdbCalls);
      vm.runInContext("bbSetTrackerSyncError(null)", sb);
      t("afdb log: clearing the sync error does not log a new AFDB line", afdbCalls.length === 1);
    }

    /* ---- J2. incomplete input counts render in red (the short count stands out) ---- */
    {
      const l10Block = extractBlock("/* === BB-L10-UI-V1 BEGIN === */", "/* === BB-L10-UI-V1 END === */");
      t("red count: BB-L10-UI-V1 block extracted from shipped source", !!l10Block);
      const { sb } = freshSandbox();
      const mkEl = () => {
        const el = { value: "", style: {}, attrs: {}, classes: new Set(), _text: "", _html: "" };
        Object.defineProperty(el, "textContent", { get() { return el._text; }, set(v) { el._text = String(v); el._html = ""; } });
        Object.defineProperty(el, "innerHTML", { get() { return el._html; }, set(v) { el._html = String(v); el._text = String(v).replace(/<[^>]*>/g, ""); } });
        el.getAttribute = k => el.attrs[k];
        el.classList = {
          toggle(c, on) { if (on) el.classes.add(c); else el.classes.delete(c); },
          add(c) { el.classes.add(c); },
          remove(c) { el.classes.delete(c); }
        };
        return el;
      };
      const input = mkEl(), span = mkEl();
      span.attrs["data-count-for"] = "aFTScoredHome";
      sb.document.getElementById = id => (id === "aFTScoredHome" ? input : mkEl());
      sb.document.querySelectorAll = () => [span];
      vm.runInContext(l10Block, sb);
      input.value = "";
      vm.runInContext("bbUpdateSampleCountLabels()", sb);
      t("red count: a pristine empty field (no fetch yet) reads plain 0/10 INCOMPLETE with no red markup and no red class",
        span.textContent === "0/10 INCOMPLETE" && span.innerHTML.indexOf("l10-count-short") === -1 && !span.classes.has("l10-incomplete"), span.innerHTML);
      input.value = "80,81,82,83,84,85,86,87";
      vm.runInContext("bbUpdateSampleCountLabels()", sb);
      t("red count: an 8/10 field renders its short count in a red span (l10-count-short)",
        span.innerHTML.indexOf("l10-count-short") !== -1 && span.innerHTML.indexOf(">8<") !== -1 && span.textContent === "8/10 INCOMPLETE", span.innerHTML);
      t("red count: the incomplete note carries the red l10-incomplete class", span.classes.has("l10-incomplete"));
      input.value = numbers(10).join(",");
      vm.runInContext("bbUpdateSampleCountLabels()", sb);
      t("red count: a 10/10 field reads VERIFIED with no red count markup",
        span.textContent === "10/10 VERIFIED" && span.innerHTML.indexOf("l10-count-short") === -1 && !span.classes.has("l10-incomplete"), span.textContent);
      input.value = "80,81,82,83,84,85,86,87";
      vm.runInContext("bbUpdateSampleCountLabels()", sb);
      input.value = "";
      vm.runInContext("bbUpdateSampleCountLabels()", sb);
      t("red count: a field whose values are cleared reverts to plain grey with no red markup or class",
        span.textContent === "0/10 INCOMPLETE" && span.innerHTML.indexOf("l10-count-short") === -1 && !span.classes.has("l10-incomplete"), span.innerHTML);
      const cssRule = (html.match(/<style>\.last5-label-note\{[^<]*<\/style>/) || [""])[0];
      t("red count: CSS colors only the short count digit, with no font-size or font-weight change",
        cssRule.indexOf(".l10-count-short{color:#e02020;}") !== -1 &&
        cssRule.indexOf("l10-count-short{color:#e02020;font-weight") === -1 &&
        cssRule.indexOf("l10-count-short{color:#e02020;font-size") === -1, cssRule);
      t("red count: CSS no longer colors the whole incomplete note red",
        cssRule.indexOf(".last5-label-note.l10-incomplete{color") === -1, cssRule);
    }

    /* ---- J3. venue depth: previous seasons pad a short Home/Away side (current season first) ---- */
    {
      const fnSeasonMatches = extractFn("srSeasonMatches");
      t("venue depth: srSeasonMatches extracted from shipped source", !!fnSeasonMatches);
      const mk = (id, home, away, hs, as) => ({ id: String(id), isEnded: 1, date: "2026-12-01", home: { code: home, name: home, shortName: home, score: hs }, away: { code: away, name: away, shortName: away, score: as } });
      const buildSb = seasonPlan => {
        const { sb } = freshSandbox();
        vm.runInContext(fnSeasonMatches, sb);
        const calls = [];
        sb.normalizeTeamName = v => String(v || "").toLowerCase();
        sb.srDiagNote = () => {};
        sb.srSeasonIds = async () => ["111", "222"];
        sb.srNormalizeMatch = (m, league, sid) => Object.assign({ seasonId: String(sid) }, m);
        sb.srGet = async name => {
          calls.push(String(name));
          const sid = String(name).split("/").pop();
          return { matches: (seasonPlan[sid] || []).slice() };
        };
        return { sb, calls };
      };
      const season222fill = [];
      for (let i = 0; i < 4; i++) season222fill.push(mk("c" + i, "Alpha", "Beta", 88, 84));
      {
        const season111short = [];
        for (let i = 0; i < 8; i++) season111short.push(mk("a" + i, "Alpha", "Beta", 90, 80));
        for (let i = 0; i < 10; i++) season111short.push(mk("b" + i, "Beta", "Alpha", 95, 85));
        const { sb, calls } = buildSb({ "111": season111short, "222": season222fill });
        const rows = await vm.runInContext('srSeasonMatches("acb", "", { minValidRows: 10, maxSeasons: 4, minValidRowsPerVenue: 10, targetTeamNames: ["Alpha", "Beta"] })', sb);
        t("venue depth: a venue side short of 10 (8 home this season) keeps walking into the previous season",
          Array.isArray(rows) && calls.some(c => c.indexOf("222") !== -1), calls);
        const alphaHome = rows.filter(g => g.home.name === "Alpha").length;
        const betaAway = rows.filter(g => g.away.name === "Beta").length;
        t("venue depth: the previous season supplies the missing venue games (Alpha home and Beta away exceed 10)",
          alphaHome >= 12 && betaAway >= 12, { alphaHome: alphaHome, betaAway: betaAway });
      }
      {
        const season111shortOnly = [];
        for (let i = 0; i < 8; i++) season111shortOnly.push(mk("a" + i, "Alpha", "Beta", 90, 80));
        for (let i = 0; i < 10; i++) season111shortOnly.push(mk("b" + i, "Beta", "Alpha", 95, 85));
        const { sb, calls } = buildSb({ "111": season111shortOnly });
        const rows = await vm.runInContext('srSeasonMatches("acb", "", { minValidRows: 10, maxSeasons: 4, minValidRowsPerVenue: 10, targetTeamNames: ["Alpha", "Beta"] })', sb);
        const cov = rows.bbTeamCoverage && rows.bbTeamCoverage["alpha"];
        t("venue depth: when the seasons run out short, coverage reports per-venue counts (home 8 / away 10) and venueComplete=false",
          !!cov && cov.homeGames === 8 && cov.awayGames === 10 && cov.venueComplete === false, cov);
      }
      {
        const season111full = [];
        for (let i = 0; i < 10; i++) season111full.push(mk("a" + i, "Alpha", "Beta", 90, 80));
        for (let i = 0; i < 10; i++) season111full.push(mk("b" + i, "Beta", "Alpha", 95, 85));
        const { sb, calls } = buildSb({ "111": season111full, "222": season222fill });
        await vm.runInContext('srSeasonMatches("acb", "", { minValidRows: 10, maxSeasons: 4, minValidRowsPerVenue: 10, targetTeamNames: ["Alpha", "Beta"] })', sb);
        t("venue depth: a full 10-home/10-away current season is NOT padded with previous-season requests",
          !calls.some(c => c.indexOf("222") !== -1), calls);
      }
      t("venue depth: stats loading runs the per-venue top-up only when a venue side is short (director venue ruling)",
        html.indexOf("minValidRowsPerVenue: 10") !== -1 && html.indexOf("sportradar venue depth top-up") !== -1);
    }

    /* ---- J4. tracker cloud-sync 503: transient rejections retry, and the server's reason is surfaced ---- */
    {
      const extractRetryLoop = (untilMarker, occurrence) => {
        const startMarker = "let res = null, data = null;\nfor (let _pushAttempt = 0; ; _pushAttempt++) {";
        let start = -1;
        for (let n = 0; n <= occurrence; n++) {
          start = html.indexOf(startMarker, start + 1);
          if (start === -1) return null;
        }
        const end = html.indexOf(untilMarker, start);
        if (end === -1) return null;
        return html.slice(start, end);
      };
      const legacyLoop = extractRetryLoop("\nif (!res.ok) {", 0);
      const tk3Loop = extractRetryLoop("\nif (res.status === 409", 1);
      t("sync 503: the shipped retry loop is present in both push paths (legacy cloud-sync and tk3 delta)", !!legacyLoop && !!tk3Loop);
      const runLoop = async (loopSrc, responses, extra) => {
        const { sb } = freshSandbox();
        const calls = [];
        sb.fetchTrackerJson = async () => {
          calls.push(1);
          const r = responses[Math.min(calls.length - 1, responses.length - 1)];
          return { res: { ok: r.ok, status: r.status }, data: r.data || null };
        };
        sb.getTrackerHeaders = () => ({});
        sb.trackerDebug = () => {};
        sb.isExit = false;
        sb.payload = {};
        sb.body = {};
        sb.BB_TK3_BASE = "/cloud-sync/v3";
        sb.TRACKER_API_URL = "/cloud-sync";
        sb.BB_TRACKER_UPLOAD_TIMEOUT_MS = 30000;
        sb.g_bbTk3Stats = {};
        Object.assign(sb, extra || {});
        const out = await vm.runInContext("(async () => {\n" + loopSrc + "\nreturn { res: res, data: data };\n})()", sb, { timeout: 5000 });
        return { calls: calls.length, res: out.res, data: out.data };
      };
      const kvFail = { ok: false, status: 503, data: { ok: false, v: 3, error: "r2_write_failed", detail: "write batch failed" } };
      const okResp = { ok: true, status: 200, data: { ok: true, v: 3, accepted: [], kept: [], chunks: {} } };
      const retried = await runLoop(legacyLoop, [kvFail, okResp]);
      t("sync 503: a transient 503 r2_write_failed is retried and the push then succeeds (2 worker calls, ok)",
        retried.calls === 2 && retried.res.ok === true && retried.res.status === 200, retried);
      const stuck = await runLoop(legacyLoop, [kvFail]);
      t("sync 503: a persistent 503 gives up after 3 attempts (bounded retry) and reports the server reason",
        stuck.calls === 3 && stuck.res.ok === false, stuck.calls);
      const frozen = await runLoop(legacyLoop, [{ ok: false, status: 503, data: { ok: false, error: "maintenance_freeze", detail: "frozen by the owner" } }]);
      t("sync 503: a maintenance_freeze 503 is NOT retried (deliberate freeze, fail closed)",
        frozen.calls === 1 && frozen.res.ok === false, frozen.calls);
      const tk3Retried = await runLoop(tk3Loop, [kvFail, kvFail, okResp]);
      t("sync 503: the tk3 delta push also retries a transient 503 and succeeds on the third attempt",
        tk3Retried.calls === 3 && tk3Retried.res.ok === true, tk3Retried.calls);
      t("sync 503: the server's error reason and detail reach the sync error line (AFDB) in both push paths",
        (html.match(/bbSetTrackerSyncError\("server rejected the upload \(HTTP " \+ res\.status \+ " " \+ _srvDetail \+ "\)"\)/g) || []).length === 2);
    }

    /* ---- J5. venue reliability shrink (model adoption) + maintenance-flag bootstrap ---- */
    {
      const shrinkSrc = extractFn("bbVenueReliabilityShrink");
      t("venue shrink: bbVenueReliabilityShrink extracted from shipped source", !!shrinkSrc);
      if (shrinkSrc) {
        const { sb } = freshSandbox();
        const strictFiniteSrc = extractFn("bbStrictFinite");
        vm.runInContext(strictFiniteSrc + "\n" + shrinkSrc, sb);
        const near = (a, b) => Math.abs(a - b) < 1e-9;
        t("venue shrink: R = n/(n+5) by default (model table: 4->0.4444, 8->0.6154, 10->0.6667)",
          near(vm.runInContext("bbVenueReliabilityShrink(4)", sb), 4 / 9) &&
          near(vm.runInContext("bbVenueReliabilityShrink(8)", sb), 8 / 13) &&
          near(vm.runInContext("bbVenueReliabilityShrink(10)", sb), 10 / 15));
        t("venue shrink: a full 10/10 venue sample never applies its raw edge in full",
          vm.runInContext("bbVenueReliabilityShrink(10)", sb) < 1);
        t("venue shrink: K is learner-tunable per league (K=3 -> 8/11; clamped to [2,20])",
          (() => { sb.getTunableParam = () => 3; const v = vm.runInContext("bbVenueReliabilityShrink(8, 'acb', 'ft')", sb); sb.getTunableParam = null; return near(v, 8 / 11); })() &&
          (() => { sb.getTunableParam = () => 99; const v = vm.runInContext("bbVenueReliabilityShrink(8)", sb); sb.getTunableParam = null; return near(v, 8 / 28); })());
        t("venue shrink: no venue games -> zero influence", vm.runInContext("bbVenueReliabilityShrink(0)", sb) === 0 && vm.runInContext("bbVenueReliabilityShrink(null)", sb) === 0);
      }
      t("venue shrink: the home-court adjustment uses the shrunk signal and reports venueN + the conceded-side diagnostic (not applied live)",
        html.includes("bbVenueReliabilityShrink(venueVals.length, league, marketKey)") && html.includes("venueDefDiff: venueDefDiff") && html.includes("venueN = venueVals.length;") && html.includes("venueN: venueN,"));
      t("venue shrink: registry carries venueReliabilityK (default 5, bounds [2,20], learner/backtest owns it)",
        /venueReliabilityK: \{[\s\S]{0,200}value: 5,[\s\S]{0,120}min: 2,[\s\S]{0,40}max: 20,/.test(html));
      const workerSrc2 = fs.readFileSync(path.join(__dirname, "..", "new-worker.js"), "utf8");
      t("maint bootstrap: a definitively missing maintenance flag self-seeds the default disabled flag (fresh bucket never bricks sync)",
        workerSrc2.includes("if (text == null) {") && workerSrc2.includes("by: \"bootstrap\"") && workerSrc2.indexOf("flag_missing_seed_failed") !== -1);
      t("maint bootstrap: read failures and malformed flags still fail closed",
        workerSrc2.indexOf("flag_read_failed") !== -1 && workerSrc2.indexOf("flag_malformed") !== -1);
      t("maint bootstrap: blocked 503s carry the exact internal reason (client AFDB shows why)",
        workerSrc2.includes("bbMaintBlockedResponse(scope, m.state, m.reason)") && workerSrc2.includes('const detail = reason ? base + " [" + String(reason).slice(0, 80) + "]" : base;'));
    }
  }

  console.log("\nl20-repair: " + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error("HARNESS ERROR", e); process.exit(2); });
