#!/usr/bin/env node
/* GODFATHER Phase 5 tests: STRICT L20 retrieval (Step 4 replacement).
   Executes the shipped bbStrictL20Window selector from index.html and proves:
     - Current-season-only: the L20 window is built exclusively from the fixture's
       exact season; previous-season games never pad a short window.
     - Unknown season identity is treated as NOT PROVEN (empty window -> the L20
       completeness gate turns this into NO PLAY, never a weakened rule).
     - The window is the newest-first 20 of current-season games, deduped upstream,
       and never skips a newer game to manufacture completeness.
     - The shipped ssBuildTeamHistory derives EVERY market row set from that one
       window (no independent per-market filter over the full game list) and
       propagates seasonId + strict metadata + BBLast20 wiring. */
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

const fnSrc = extractFn("bbStrictL20Window");
t("shipped bbStrictL20Window extracted", !!fnSrc);

function runWindow(games, seasonId) {
  const sandbox = { console, Date, JSON, Math, Number, Array, String, Boolean, isFinite };
  vm.createContext(sandbox);
  vm.runInContext(fnSrc, sandbox);
  return vm.runInContext("bbStrictL20Window(" + JSON.stringify(games) + ", " + JSON.stringify(seasonId) + ")", sandbox);
}

const mk = (i, season) => ({ eventId: "g" + i, ts: 1700000000 + i * 86400, seasonId: season, myFT: 100, oppFT: 90 });

(async () => {
  /* 1. unknown season identity -> NOT PROVEN, empty window */
  {
    const r = runWindow([mk(1, "s1"), mk(2, "s1")], "");
    t("unknown season identity is treated as NOT PROVEN (empty window)", r.status === "SEASON_IDENTITY_UNKNOWN" && r.window.length === 0);
    t("unknown-season meta still reports the 20 requirement", r.required === 20);
  }

  /* 2. current-season-only selection */
  {
    const games = [];
    for (let i = 0; i < 25; i++) games.push(mk(i, "cur"));
    const r = runWindow(games, "cur");
    t("25 current-season games yield a CURRENT_SEASON_ONLY window of 20", r.status === "CURRENT_SEASON_ONLY" && r.window.length === 20);
    t("window is newest-first", r.window[0].eventId === "g24" && r.window[19].eventId === "g5");
    t("all window games carry the fixture season id", r.window.every(g => g.seasonId === "cur"));
  }

  /* 3. previous-season games never pad a short current-season window */
  {
    const games = [];
    for (let i = 0; i < 15; i++) games.push(mk(i, "cur"));
    for (let i = 15; i < 30; i++) games.push(mk(i, "prev"));
    const r = runWindow(games, "cur");
    t("15 current + 15 previous stays INCOMPLETE — no previous-season padding", r.status === "CURRENT_SEASON_INCOMPLETE" && r.window.length === 0);
    t("meta reports both pools honestly", r.currentSeasonGames === 15 && r.previousSeasonGames === 15);
    t("previous-season fallback never fires without proven completion", r.previousSeasonUsed === false && r.previousSeasonProvenComplete === false);
  }

  /* 4. zero current-season games */
  {
    const r = runWindow([mk(1, "prev"), mk(2, "prev")], "cur");
    t("no current-season games -> NO_CURRENT_SEASON_GAMES, empty window", r.status === "NO_CURRENT_SEASON_GAMES" && r.window.length === 0 && r.previousSeasonGames === 2);
  }

  /* 5. games without identity/timestamp can never enter the window */
  {
    const games = [mk(1, "cur"), { ts: 123, seasonId: "cur" }, { eventId: "x", seasonId: "cur" }, null].concat(Array.from({ length: 25 }, (_, i) => mk(i + 10, "cur")));
    const r = runWindow(games, "cur");
    t("records without event id or timestamp are excluded from the window", r.status === "CURRENT_SEASON_ONLY" && r.window.length === 20 && r.window.every(g => g.eventId && Number.isFinite(Number(g.ts))));
  }

  /* 6. structural: the shipped fetch path derives every market row set from ONE strict window */
  const buildSrc = extractFn("ssBuildTeamHistory");
  t("shipped ssBuildTeamHistory extracted", !!buildSrc);
  t("ssBuildTeamHistory selects the window via bbStrictL20Window", /const _bbStrictL20 = bbStrictL20Window\(games, _bbFixtureSeasonId\);/.test(buildSrc));
  t("FT rows derive from the strict window", /const ftRows = _bbWindow\.filter\(_sofaBaseValid\);/.test(buildSrc));
  t("H1/H2 rows derive from the strict window (no substitution from older games)", /const h1Rows = _bbWindow\.filter\(_sofaHalfValid\);/.test(buildSrc) && /const h2Rows = h1Rows;/.test(buildSrc));
  t("quarter rows derive from the strict window", /_sofaRegPeriods === 4 \? _bbWindow\.filter\(_sofaQuarterValid\) : \[\];/.test(buildSrc));
  t("venue rows are current-season-first, cross-season padded only when the current season cannot fill 20 (director order 2026-12-12)", /_seasonOf\(g\) === _bbFixtureSeasonId/.test(buildSrc) && /bbVenueRowsCurrentFirst\(current, pad, 20\)/.test(buildSrc));
  t("venue rows fail closed on unknown fixture season — no cross-season padding", /current\.length >= 20 \|\| !_bbFixtureSeasonId/.test(buildSrc));
  t("venue padding never touches the strict overall L20 window", /const ftRows = _bbWindow\.filter\(_sofaBaseValid\);/.test(buildSrc) && !/_bbWindow\.filter\(g => validFn\(g\) && g\.isHome === home && _seasonOf\(g\) !== _bbFixtureSeasonId/.test(buildSrc));
  t("no per-market row set is filtered from the full game list anymore", !/games\.filter\(_sofaBaseValid\)\.slice/.test(buildSrc) && !/games\.filter\(_sofaHalfValid\)\.slice/.test(buildSrc) && !/games\.filter\(_sofaQuarterValid\)\.slice/.test(buildSrc));
  t("fetched game records carry season identity", /seasonId: ev\.season && ev\.season\.id != null \? String\(ev\.season\.id\) : ""/.test(buildSrc));
  t("market rows propagate season identity downstream", /seasonId: g\.seasonId \|\| "",/.test(buildSrc));
  t("strict metadata is exposed on the stats object", /out\.strictL20 = \{/.test(buildSrc) && /status: _bbStrictL20\.status/.test(buildSrc) && /previousSeasonUsed: false/.test(buildSrc));
  t("fixture season identity is resolved from fixture meta with model fallback", /getCurrentFixtureMeta/.test(buildSrc) && /bbModelSeasonId/.test(buildSrc));

  /* 7. structural: the canonical BBLast20 store is wired to the fetch path */
  t("fetch path records games into BBLast20 with season identity", /BBLast20\.recordGames\(/.test(buildSrc) && /provider: "sofascore"/.test(buildSrc));
  const storeBlock = extractBlock("/* === BB-HIST-LAST20-V1 BEGIN === */", "/* === BB-HIST-LAST20-V1 END === */");
  t("BBLast20 store exposes recordGames/getWindow/views/status", !!storeBlock && /recordGames: recordGames/.test(storeBlock) && /views: views/.test(storeBlock) && /status: status/.test(storeBlock));

  /* 8. structural: the strict selector itself never pads */
  t("selector has no cross-season merge and caps at exactly 20", !/previousSeasonUsed = true/.test(fnSrc) && /meta\.window = current\.slice\(0, REQUIRED\)/.test(fnSrc));

  /* 9. structural: the live ESPN path resolves the target season from the league calendar only
     (VERIFIED-BB-SEASON-CAL-V1) - the newest-fetched-game fallback that could adopt the previous
     season as CURRENT_SEASON_ONLY at a season opener must never return. */
  const schedCoreSrc = extractFn("fetchScheduleCore");
  t("shipped fetchScheduleCore extracted", !!schedCoreSrc);
  t("target season is resolved from the league calendar", /const _bbTargetSeason = String\(getCurrentSeasonYear\(leagueKey\)\);/.test(schedCoreSrc || "") && /_bbSeasonResolution = "league_calendar"/.test(schedCoreSrc || ""));
  t("no newest-game season fallback remains in fetchScheduleCore", !/_bbRefSeasonIds/.test(schedCoreSrc || "") && !/provider_active_season/.test(schedCoreSrc || ""));
  t("season calendar verification marker is present", /VERIFIED-BB-SEASON-CAL-V1/.test(schedCoreSrc || ""));

  console.log(`\nstrict-l20 tests: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("SUITE ERROR:", e); process.exit(1); });
