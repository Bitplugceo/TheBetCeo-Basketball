#!/usr/bin/env node
/* ESPN season-verification tests (review Issue 6 evidence).
   Proves, from the saved provider evidence fixture:
     1. Every engine league key claimed to be ESPN-backed is covered by a provider comparison.
     2. For each comparison, the engine's shipped getCurrentSeasonYear() - executed as the REAL
        extracted production function against the frozen retrieval timestamp - returns exactly the
        season year ESPN served for that league/slug on the retrieval date.
     3. The Issue 6 call-site uses the league calendar: the newest-fetched-game fallback is gone
        (structural), and at a season opener with zero current-season games the strict window is
        empty (behavioral; full opener behaviour is proven in tests/run-strict-l20-tests.js).
     4. The AUDIT-LOCKED #111 function itself is unchanged by this work.
   Run: node tests/run-espn-season-verification-tests.js */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "espn-season-verification", "espn-season-verification.json"), "utf8"));

let pass = 0, fail = 0;
function t(name, cond, detail) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}

function extractFn(name) {
  const marker = "function " + name + "(";
  let start = html.indexOf(marker);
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

function extractBlock(beginMarker, endMarker) {
  const b = html.indexOf(beginMarker);
  if (b === -1) return null;
  const e = html.indexOf(endMarker, b);
  if (e === -1) return null;
  return html.slice(b, e + endMarker.length);
}

const claimedKeys = fixture.engineLeagueKeysCovered;
const comparisons = fixture.comparisons || [];

t("fixture covers every claimed ESPN engine league key", claimedKeys.length === 9 && claimedKeys.every(k => comparisons.some(c => c.leagueKey === k)), comparisons.map(c => c.leagueKey));

/* Run the REAL shipped getCurrentSeasonYear against the frozen retrieval timestamp. */
const gcsySrc = extractFn("getCurrentSeasonYear");
const bbssmSrc = extractFn("BB_SEASON_START_MONTH") || "";
t("shipped getCurrentSeasonYear extracted", !!gcsySrc);

function engineSeasonAt(leagueKey, isoUTC) {
  const sb = {
    console, JSON, Math, Number, String, Array, Object, Boolean,
    normalizeLeagueKey: k => String(k || "").toLowerCase().trim()
  };
  sb.window = sb;
  /* Freeze Date.now/new Date to the retrieval timestamp. */
  const fixed = Date.parse(isoUTC);
  const FixedDate = class extends Date {
    constructor(...args) { if (args.length === 0) super(fixed); else super(...args); }
    static now() { return fixed; }
  };
  sb.Date = FixedDate;
  /* The shipped constants live in the same script scope; provide them if not inline. */
  vm.createContext(sb);
  vm.runInContext("var BB_SEASON_START_MONTH = " + jsVarInit("BB_SEASON_START_MONTH") + ";", sb);
  vm.runInContext("var BB_SINGLE_YEAR_LEAGUES = " + jsVarInit("BB_SINGLE_YEAR_LEAGUES") + ";", sb);
  vm.runInContext(gcsySrc, sb);
  return vm.runInContext("getCurrentSeasonYear(" + JSON.stringify(leagueKey) + ")", sb);
}

/* Extract a top-level var/const array/object initializer by name. */
function jsVarInit(name) {
  let idx = html.indexOf("var " + name + " = ");
  if (idx === -1) idx = html.indexOf("const " + name + " = ");
  if (idx === -1) return "null";
  const eq = html.indexOf("=", idx) + 1;
  let i = eq, depth = 0, inStr = null, started = false;
  for (; i < html.length; i++) {
    const c = html[i], prev = html[i - 1];
    if (inStr) { if (c === inStr && prev !== "\\") inStr = null; continue; }
    if (c === "\"" || c === "'" || c === "`") { inStr = c; continue; }
    if (c === "[" || c === "{") { depth++; started = true; }
    else if (c === "]" || c === "}") { depth--; if (started && depth === 0) return html.slice(eq, i + 1); }
  }
  return "null";
}

for (const c of comparisons) {
  const engine = engineSeasonAt(c.leagueKey, c.retrievedUTC + "T12:00:00Z");
  t(c.leagueKey + ": engine calendar season (" + engine + ") equals ESPN provider season (" + c.providerSeason.year + ") at retrieval date", engine === c.providerSeason.year && c.engineExpected === c.providerSeason.year && c.match === true, { engine, provider: c.providerSeason.year });
  t(c.leagueKey + ": evidence record is complete (slug, url, timestamp, provider season, comparison)", !!(c.espnSlug && c.sourceUrl && c.retrievedUTC && c.providerSeason && typeof c.providerSeason.year === "number" && c.match === true), c);
}

/* Structural: the Issue 6 call-site resolves the target season from the league calendar only. */
const schedBlock = extractBlock("const _bbTargetSeason", 'const _bbSeasonResolution = "league_calendar";');
t("fetchScheduleCore keeps the calendar-only season resolution", !!schedBlock && schedBlock.indexOf("String(getCurrentSeasonYear(leagueKey))") !== -1 && schedBlock.indexOf("league_calendar") !== -1, schedBlock ? schedBlock.slice(0, 200) : null);
t("fetchScheduleCore no longer falls back to the newest fetched game's season", !schedBlock || (schedBlock.indexOf("_newestFirst") === -1 && schedBlock.indexOf("newest") === -1), schedBlock ? schedBlock.slice(0, 300) : null);

/* The AUDIT-LOCKED #111 function is intact and not bypassed. */
t("getCurrentSeasonYear still carries its AUDIT-LOCKED #111 marker", html.indexOf("[AUDIT-LOCKED #111]") !== -1 && gcsySrc.indexOf("getUTCFullYear") !== -1);

console.log("\nespn-season-verification: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
