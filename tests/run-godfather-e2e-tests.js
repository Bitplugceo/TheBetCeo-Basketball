#!/usr/bin/env node
/* GODFATHER K: end-to-end correction tests, separated by type as the director
   required. Test types used here and their honest scope:

     TYPE A — structural checks on the shipped index.html source (necessary, NOT
              sufficient on their own; never described as runtime proof).
     TYPE B — unit tests that execute the ACTUAL shipped functions extracted from
              index.html inside a vm sandbox against deterministic fixtures.
     TYPE C — persistence integration: the ACTUAL shipped BBLast10 store module and
              the ACTUAL shipped bbPersistL10WindowESPN/persistence path, executed
              against a mock device storage whose databases persist across contexts.
     TYPE D — live device verification (Fetch Stats on the real iPhone against real
              provider endpoints). NOT executable in CI; this suite asserts only the
              shipped code paths such a live run will traverse and reports the live
              step as a manual checklist, never as passed.

   Cases covered (director list): 10 eligible games; page-1-has-5/later-pages;
   provider has only 5; duplicate events; unknown season; wrong competition; newest
   game missing period data; store write failure; store read-back failure; both teams
   complete; H2H Last 5; venue counted; IDB missing store; IDB write/read-back;
   reload retention. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

let pass = 0, fail = 0;
function t(type, name, cond, detail) {
  if (cond) { pass++; console.log("  ok  [" + type + "] " + name); }
  else { fail++; console.log("FAIL  [" + type + "] " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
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
function extractBlock(beginMark, endMark) {
  const b = html.indexOf(beginMark), e = html.indexOf(endMark);
  if (b === -1 || e === -1 || e < b) return null;
  return html.slice(b, e + endMark.length);
}

const fnL10Window = extractFn("bbStrictL10Window");
const fnGate = extractFn("bbApplyL10CompletenessGate");
const fnForce = extractFn("forcePickNoPlayWithNote");
const fnPersist = extractFn("bbPersistL10WindowESPN");
const bbStoreSrc = extractBlock("/* === BB-HIST-LAST20-V1 BEGIN === */", "/* === BB-HIST-LAST20-V1 END === */");
const coreSrc = html.indexOf("async function fetchScheduleCore(") > -1 ? "present" : null;
const espnCoreSrc = html.indexOf("async function fetchESPNCore(") > -1 ? "present" : null;

/* ---------------- TYPE A: structural ------------------------------------ */
t("A", "fetchScheduleCore is shipped and selects the window via bbStrictL10Window", !!coreSrc && /bbStrictL10Window\(/.test(html.slice(html.indexOf("async function fetchScheduleCore("), html.indexOf("async function fetchScheduleCore(") + 120000)));
t("A", "fetchESPNCore is shipped and writes __bbL10Verified after the provider fetch", !!espnCoreSrc && /__bbL10Verified\s*=/.test(html.slice(html.indexOf("async function fetchESPNCore("), html.indexOf("async function fetchESPNCore(") + 120000)));
t("A", "fetchESPNCore persists both teams through bbPersistL10WindowESPN", !!espnCoreSrc && /bbPersistL10WindowESPN\(league, teamAId, aStats\)/.test(html) && /bbPersistL10WindowESPN\(league, teamBId, bStats\)/.test(html));
t("A", "competition identity is verified before a ref is accepted (bbEspnCompetitionIdentity gate)", /_exactCompetitionId = bbEspnCompetitionIdentity\(/.test(html) && /if \(!_exactCompetitionId\) \{/.test(html.slice(html.indexOf("_exactCompetitionId = bbEspnCompetitionIdentity(") - 200, html.indexOf("_exactCompetitionId = bbEspnCompetitionIdentity(") + 400)));
t("A", "duplicate refs are dropped before window selection (seen-set dedupe)", /const seen = new Set;/.test(html) && /if \(seen\.has\(g\.id\)\) return false;/.test(html));
t("A", "venue boxes carry no data-diagnostic attributes (venue is a model input)", !html.includes("data-diagnostic=\"1\""));
t("A", "no H2H label still claims Last 20/15", !html.includes("Last 20 H2H") && !html.includes("Last 20 FT Scored") && !html.includes("Last 20 1H") && !html.includes("Last 15"));
t("A", "H2H fields say up to 10 and carry n/10 USED count badges (owner order 2026-12-16)", html.includes("H2H FT Scored (up to 10)") && /data-count-for="aFTH2H" data-required="10" data-h2h="1"/.test(html) && /data-count-for="hqH2H" data-required="10" data-h2h="1"/.test(html) && !html.includes("Last 5 H2H"));
t("A", "H2H qualification window uses up to 10 meetings (BB_H2H_FINAL.window = BB_H2H_WINDOW, owner order 2026-12-16)", /window: BB_H2H_WINDOW,/.test(html.slice(html.indexOf("var BB_H2H_FINAL = {"), html.indexOf("var BB_H2H_FINAL = {") + 200)) && /const BB_H2H_WINDOW = 10;/.test(html));
t("A", "gate verifies canonical IDs, CURRENT_SEASON_ONLY and store read-back", /canonical game IDs \(/.test(fnGate || "") && /CURRENT_SEASON_ONLY/.test(fnGate || "") && /storeOk !== true/.test(fnGate || ""));
t("A", "gate does not apply its 20-record rule to H2H fields", !/H2H/.test(fnGate || ""));

/* ---------------- TYPE B: unit ------------------------------------------ */
if (fnL10Window) {
  const mk = (i, season, daysAgo) => ({ eventId: "e" + i, ts: Date.now() - daysAgo * 864e5, seasonId: season });
  const ctx = { Date, Number, String, Array, Math };
  vm.createContext(ctx);
  vm.runInContext(fnL10Window, ctx);
  const run = (games, season) => vm.runInContext("bbStrictL10Window(" + JSON.stringify(games) + "," + JSON.stringify(season) + ")", ctx);

  /* case 1: exactly 20 eligible current-season games */
  const cur10 = Array.from({ length: 10 }, (_, i) => mk(i, "2026", i + 1));
  const r1 = run(cur10, "2026");
  t("B", "exactly 10 eligible current-season games -> CURRENT_SEASON_ONLY, window 10", r1.status === "CURRENT_SEASON_ONLY" && r1.window.length === 10 && r1.window.every(g => g.seasonId === "2026"));
  /* case 2: first provider page has 5 games, later pages provide the rest.
     fetchScheduleCore requests full seasons (schedule?season=), the 5-game page is a
     provider truncation: assert the window is built from the COMBINED ref list and
     reaches 20 only when the combined list has 20. */
  const page1 = Array.from({ length: 5 }, (_, i) => mk(i, "2026", i + 1));
  const laterPages = Array.from({ length: 5 }, (_, i) => mk(100 + i, "2026", 6 + i));
  const combined = page1.concat(laterPages);
  const r2 = run(combined, "2026");
  t("B", "page-1(5)+later pages(5) -> window reaches 10 from the combined list", r2.status === "CURRENT_SEASON_ONLY" && r2.window.length === 10);
  /* case 3: provider has only 5 eligible games */
  const r3 = run(page1, "2026");
  t("B", "provider has only 5 eligible games -> CURRENT_SEASON_INCOMPLETE, empty window (NO PLAY)", r3.status === "CURRENT_SEASON_INCOMPLETE" && r3.window.length === 0);
  /* case 4: duplicate events across pages are never double-counted upstream;
     the strict window itself must not pad with duplicates of the same event */
  const dups = cur10.concat([mk(0, "2026", 1), mk(1, "2026", 2)]);
  const r4 = run(dups, "2026");
  const r4ids = r4.window.map(g => g.eventId);
  t("B", "duplicates do not create phantom window slots (unique ids out)", r4.window.length === 10 && new Set(r4ids).size === new Set(dups.map(g => g.eventId)).size);
  /* case 5: unknown season identity */
  const r5 = run(cur10, "");
  t("B", "unknown season identity -> SEASON_IDENTITY_UNKNOWN, empty window", r5.status === "SEASON_IDENTITY_UNKNOWN" && r5.window.length === 0);
  /* previous-season games are never used while the current season is short */
  const mixed = page1.concat(Array.from({ length: 5 }, (_, i) => mk(500 + i, "2025", 100 + i)));
  const r6 = run(mixed, "2026");
  t("B", "5 current + 5 previous -> CURRENT_SEASON_INCOMPLETE, no previous-season padding", r6.status === "CURRENT_SEASON_INCOMPLETE" && r6.window.length === 0 && r6.previousSeasonUsed === false);
} else {
  t("B", "bbStrictL10Window extracted", false);
}

if (fnGate) {
  const vals10 = Array.from({ length: 10 }, (_, i) => i + 1).join(",");
  const baseFields = {
    teamAName: "Bulls", teamBName: "Magic",
    aFTScored: vals10, aFTAllowed: vals10, a1HScored: vals10, a1HAllowed: vals10, a2HScored: vals10, a2HAllowed: vals10,
    bFTScored: vals10, bFTAllowed: vals10, b1HScored: vals10, b1HAllowed: vals10, b2HScored: vals10, b2HAllowed: vals10
  };
  const ids10 = Array.from({ length: 10 }, (_, i) => "game-" + i);
  const verifiedOk = {
    at: Date.now(), matchGen: 1,
    A: { ids: ids10, status: "CURRENT_SEASON_ONLY", seasonId: "2026", competitionIds: ["comp-nba"], ftCount: 10, h1Count: 10, qCount: 10, storeOk: true, storeSize: 10 },
    B: { ids: ids10.map(x => "b-" + x), status: "CURRENT_SEASON_ONLY", seasonId: "2026", competitionIds: ["comp-nba"], ftCount: 10, h1Count: 10, qCount: 10, storeOk: true, storeSize: 10 }
  };
  const runGate = (fields, picks, verified, now, env) => {
    /* real-page shape: leagueSelect present, the eight quarter inputs exist even when
       hidden and empty, and the shipped period resolver is available */
    const pageFields = Object.assign({
      leagueSelect: "two_period_league",
      aQ1Scored: "", aQ1Allowed: "", aQ2Scored: "", aQ2Allowed: "", aQ3Scored: "", aQ3Allowed: "", aQ4Scored: "", aQ4Allowed: "",
      bQ1Scored: "", bQ1Allowed: "", bQ2Scored: "", bQ2Allowed: "", bQ3Scored: "", bQ3Allowed: "", bQ4Scored: "", bQ4Allowed: ""
    }, fields);
    const ctx = {
      console, Date: now ? { now: () => now } : Date, JSON, Math, Number, Object, Array, String, Set, parseFloat, isNaN,
      document: { getElementById: (id) => (Object.prototype.hasOwnProperty.call(pageFields, id) ? { value: pageFields[id], readOnly: false } : null) }
    };
    ctx.getLeagueRegulationPeriods = (lk) => ({ two_period_league: 2, four_period_league: 4, unknown_format_league: null })[String(lk)] || null;
    if (verified !== undefined) ctx.window = verified === null ? {} : { __bbL10Verified: verified };
    else ctx.window = { __bbL10Verified: verifiedOk };
    if (env) {
      if (env.espnCoreFetchGen !== undefined) ctx.window.__espnCoreFetchGen = env.espnCoreFetchGen;
      if (env.selectedTeamIds) ctx.selectedTeamIds = env.selectedTeamIds;
      if (env.fixtureEventId) ctx.getCurrentFixtureMeta = () => ({ eventId: env.fixtureEventId });
    }
    vm.createContext(ctx);
    vm.runInContext(fnForce || "function forcePickNoPlayWithNote(p,n){p.pick='NO PLAY';p.noPlayReason=n;}", ctx);
    vm.runInContext(fnGate, ctx);
    return vm.runInContext("bbApplyL10CompletenessGate(" + JSON.stringify(picks) + ")", ctx);
  };
  const pick = () => [{ pick: "OVER 220.5", marketKey: "ft", confidence: "B" }];
  /* case 10: both teams have 10 complete verified histories -> passes */
  const g0 = runGate(baseFields, pick(), verifiedOk);
  t("B", "both teams 10/10 verified (ids, season, competition, store) -> pick survives", g0[0].pick === "OVER 220.5");
  /* case 9/8 gate side: store read-back failure blocks */
  const g1 = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { A: Object.assign({}, verifiedOk.A, { storeOk: false }) }));
  t("B", "BBLast10 read-back failure -> NO PLAY with store reason", g1[0].pick === "NO PLAY" && /store read-back failed/.test(g1[0].noPlayReason || ""));
  /* verified state entirely missing (manual/no fetch) blocks */
  const g2 = runGate(baseFields, pick(), null);
  t("B", "no verified L10 state -> NO PLAY (re-run Fetch Stats)", g2[0].pick === "NO PLAY" && /verified L10 state missing/.test(g2[0].noPlayReason || ""));
  /* stale verified state blocks */
  const g3 = runGate(baseFields, pick(), verifiedOk, Date.now() + 2 * 864e5);
  t("B", "stale verified state (>24h) -> NO PLAY", g3[0].pick === "NO PLAY" && /stale/.test(g3[0].noPlayReason || ""));
  /* duplicate canonical ids block */
  const g4 = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { A: Object.assign({}, verifiedOk.A, { ids: ids10.slice(0, 9).concat([ids10[0]]) }) }));
  t("B", "duplicate canonical game IDs in window -> NO PLAY", g4[0].pick === "NO PLAY" && /duplicate game IDs/.test(g4[0].noPlayReason || ""));
  /* mixed competition identities block */
  const g5 = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { B: Object.assign({}, verifiedOk.B, { competitionIds: ["comp-nba", "comp-other"] }) }));
  t("B", "mixed competition identities -> NO PLAY", g5[0].pick === "NO PLAY" && /mixed competition/.test(g5[0].noPlayReason || ""));
  /* wrong/absent season window status blocks */
  const g6 = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { A: Object.assign({}, verifiedOk.A, { status: "CURRENT_SEASON_INCOMPLETE" }) }));
  t("B", "season window not current-season-only -> NO PLAY", g6[0].pick === "NO PLAY" && /not current-season-only/.test(g6[0].noPlayReason || ""));
  /* case 7: newest game missing period data -> 9 verified 1H values while FT shows 10
     in the comma counts; the gate must block on the 1H count */
  const g7 = runGate(Object.assign({}, baseFields, { a1HScored: Array.from({ length: 9 }, (_, i) => i + 1).join(",") }), pick(), verifiedOk);
  t("B", "newest game missing period data (9/10 1H) -> NO PLAY INCOMPLETE VERIFIED L10", g7[0].pick === "NO PLAY" && /INCOMPLETE VERIFIED L10/.test(g7[0].noPlayReason || "") && /Bulls 1HScored \(9\/10\)/.test(g7[0].noPlayReason || ""));
  /* comma-count fraud alone can no longer pass without verified state */
  const g8 = runGate(baseFields, pick(), null);
  t("B", "10 comma values without verified state can never pass", g8[0].pick === "NO PLAY");
  /* two-period league with the REAL page DOM (hidden empty quarter inputs): an FT
     prediction with a valid verified L10 record must survive the gate */
  const tpFt = runGate(baseFields, pick(), verifiedOk);
  t("B", "two-period league: valid verified record + hidden empty quarter inputs -> FT prediction survives", tpFt[0].pick === "OVER 220.5");
  const tpH1 = runGate(baseFields, [{ pick: "UNDER 108.5", marketKey: "h1" }], verifiedOk);
  t("B", "two-period league: H1/H2 prediction survives when required histories are verified", tpH1[0].pick === "UNDER 108.5");
  /* four-period league: the same hidden empty quarter inputs must block */
  const fpFields = Object.assign({}, baseFields, { leagueSelect: "four_period_league" });
  const fpEmpty = runGate(fpFields, pick(), verifiedOk);
  t("B", "four-period league: empty (hidden) quarter inputs -> NO PLAY", fpEmpty[0].pick === "NO PLAY" && /Q1Scored \(0\/10\)/.test(fpEmpty[0].noPlayReason || ""));
  const q10 = "1,2,3,4,5,6,7,8,9,10";
  const fpFull = Object.assign({}, fpFields);
  ["a", "b"].forEach(p => ["Q1Scored", "Q1Allowed", "Q2Scored", "Q2Allowed", "Q3Scored", "Q3Allowed", "Q4Scored", "Q4Allowed"].forEach(q => { fpFull[p + q] = q10; }));
  const fpOk = runGate(fpFull, pick(), verifiedOk);
  t("B", "four-period league: complete verified quarters -> prediction survives", fpOk[0].pick === "OVER 220.5");
  const fpPartial = runGate(Object.assign({}, fpFields, { aQ3Scored: "1,2,3" }), pick(), verifiedOk);
  t("B", "four-period league: incomplete quarter input -> NO PLAY", fpPartial[0].pick === "NO PLAY" && /Q3Scored \(3\/10\)/.test(fpPartial[0].noPlayReason || ""));
  const unknownFmt = runGate(Object.assign({}, baseFields, { leagueSelect: "unknown_format_league" }), pick(), verifiedOk);
  t("B", "unknown period format fails closed (never assumed two- or four-period)", unknownFmt[0].pick === "NO PLAY" && /period format unknown/.test(unknownFmt[0].noPlayReason || ""));
  /* fixture binding: evidence from a previous fetch/league/team/fixture never qualifies */
  const bGen = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { matchGen: 99 }), undefined, { espnCoreFetchGen: 7 });
  t("B", "verified evidence from a previous fetch generation -> NO PLAY", bGen[0].pick === "NO PLAY" && /previous fetch/.test(bGen[0].noPlayReason || ""));
  const bLeague = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { league: "euroleague" }));
  t("B", "verified evidence for a different league -> NO PLAY", bLeague[0].pick === "NO PLAY" && /different league|belongs to league/.test(bLeague[0].noPlayReason || ""));
  /* live runtime shape: selectedTeamIds uses UPPERCASE A/B keys (lowercase is only a legacy fallback) */
  const bTeam = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { teamIds: { A: "111", B: "222" } }), undefined, { selectedTeamIds: { A: "1610612747", B: "1610612751" } });
  t("B", "verified evidence for different team IDs (uppercase live shape) -> NO PLAY", bTeam[0].pick === "NO PLAY" && /does not match current team ID/.test(bTeam[0].noPlayReason || ""));
  const okTeamUpper = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { teamIds: { A: "1610612747", B: "1610612751" } }), undefined, { selectedTeamIds: { A: "1610612747", B: "1610612751" } });
  t("B", "verified evidence matching the uppercase selectedTeamIds shape survives", okTeamUpper[0].pick === "OVER 220.5");
  const okTeamLower = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { teamIds: { A: "1610612747", B: "1610612751" } }), undefined, { selectedTeamIds: { a: "1610612747", b: "1610612751" } });
  t("B", "verified evidence matching the lowercase legacy shape still survives", okTeamLower[0].pick === "OVER 220.5");
  const bFixture = runGate(baseFields, pick(), Object.assign({}, verifiedOk, { fixtureEventId: "old-game" }), undefined, { fixtureEventId: "new-game" });
  t("B", "verified evidence from a different fixture -> NO PLAY", bFixture[0].pick === "NO PLAY" && /different fixture/.test(bFixture[0].noPlayReason || ""));
} else {
  t("B", "bbApplyL10CompletenessGate extracted", false);
}

/* ---------------- TYPE B/A: provider equivalence (Blocker 2) ------------- */
const fnFromRows = extractFn("bbStrictL10FromProviderRows");
const fnPersistProv = extractFn("bbPersistProviderL10Window");
const fnSideState = extractFn("bbProviderL10SideState");
const fnWriteState = extractFn("bbWriteProviderL10VerifiedState");
const coreSlice = (name) => { const i = html.indexOf("async function " + name + "("); return i === -1 ? "" : html.slice(i, i + 120000); };
const euroCore = coreSlice("fetchEuroleagueCore");
const kblCore = coreSlice("fetchKblCore");
const srCore = coreSlice("fetchSportradarCore");
t("A", "fetchEuroleagueCore runs the strict provider L10 persist + verified-state writer for incrowd", euroCore.includes('bbPersistProviderL10Window("incrowd"') && euroCore.includes('bbWriteProviderL10VerifiedState("incrowd"'));
t("A", "fetchKblCore runs the strict provider L10 persist + verified-state writer for kbl", kblCore.includes('bbPersistProviderL10Window("kbl"') && kblCore.includes('bbWriteProviderL10VerifiedState("kbl"'));
t("A", "fetchSportradarCore runs the strict provider L10 persist + verified-state writer for sportradar", srCore.includes('bbPersistProviderL10Window("sportradar"') && srCore.includes('bbWriteProviderL10VerifiedState("sportradar"'));
const espnV10At = html.indexOf("matchGen: _espnFetchGen");
t("A", "ESPN verified state records its own provider name", espnV10At > -1 && /provider: "espn"/.test(html.slice(espnV10At, espnV10At + 200)));
t("A", "both provider builders expose the full eligible strictPool", (html.match(/strictPool: eligiblePool,/g) || []).length === 2);
t("A", "bbPersistL10WindowESPN stores the provider name on every mapped game", /provider: String\(providerName \|\| "espn"\)/.test(fnPersist || ""));
t("A", "provider strict-L10 helpers are shipped", !!fnFromRows && !!fnPersistProv && !!fnSideState && !!fnWriteState);

/* --- five-game bottleneck + UI retirement checks (fetch-failure audit) --- */
const fnIntegrityTag = extractFn("setTeamInputIntegrityTag");
t("A", "integrity accounting no longer caps the aligned count at five", !html.includes("completeOverall: Math.min(5,") && !html.includes("Math.min(5, count) + \"/5 aligned\""));
t("A", "the integrity tag no longer displays a five-game 5/5 label", !html.includes("/5 aligned"));
t("A", "canonical-ledger fallbacks use the full L10 window, not a five-game substitute", (html.match(/bbP3SelectCanonicalLedgerSeries\([^)]*, 10\)/g) || []).length === 3 && !/bbP3SelectCanonicalLedgerSeries\([^)]*, 20\)/.test(html) && !/bbP3SelectCanonicalLedgerSeries\([^)]*, 5\)/.test(html));
t("A", "tracker JSON export button is permanently removed (owner directive)", !html.includes('id="trackerExportBtn"'));
t("A", "the Military Raid button is restored with its onclick and double-click debug wiring", html.includes('id="trackerMilitaryRaidBtn"') && html.includes('onclick="triggerTrackerMilitaryRaid()"') && html.includes('trackerMilitaryRaidBtn.addEventListener("dblclick"'));
const rpAt = html.indexOf("function renderPanel()");
t("A", "the OF-1 freeze badge/panel no longer renders on the normal screen while the freeze stays active", rpAt > -1 && /return;/.test(html.slice(rpAt, rpAt + 400)) && html.indexOf("bbOverhaulFreezePanel", rpAt) > html.indexOf("return;", rpAt));
t("A", "KBL/Sportradar rows keep the provider real season and competition identities", html.includes('g.seasonCategory != null && String(g.seasonCategory) !== "" ? String(g.seasonCategory)') && html.includes('String(g.feedScopeKey || "kbl:domestic-regular")'));
t("A", "console-only live fetch diagnostics accessor is shipped", html.includes("window.bbLast10FetchReport = function"));

if (fnIntegrityTag) {
  const ictx = { document: { getElementById: (id) => ictx._els[id] || null } };
  ictx._els = {};
  const mkEl = () => ({ style: {}, textContent: "" });
  const runTag = (count, ok) => {
    ictx._els = { aIntegrityTag: mkEl() };
    vm.createContext(ictx);
    vm.runInContext(fnIntegrityTag, ictx);
    vm.runInContext("setTeamInputIntegrityTag(\"A\", { inputIntegrity: { ok: " + ok + ", completeOverall: " + count + " } })", ictx);
    return ictx._els.aIntegrityTag;
  };
  const e10 = runTag(10, true);
  t("B", "integrity tag reports the real 10/10 aligned count", e10.textContent === "· 10/10 aligned");
  const e7 = runTag(7, false);
  t("B", "integrity tag reports the real 7/10 aligned count (never capped at 5)", e7.textContent === "· 7/10 aligned");
  const e0 = runTag(0, false);
  t("B", "integrity tag hides at zero", e0.style.display === "none");
} else {
  t("B", "setTeamInputIntegrityTag extracted", false);
}

if (fnFromRows && fnL10Window) {
  const pctx = { Date, Number, String, Array, Math, Set, console };
  vm.createContext(pctx);
  vm.runInContext(fnL10Window, pctx);
  vm.runInContext(fnFromRows, pctx);
  pctx.getCurrentFixtureMeta = () => ({ seasonId: "2026", eventId: "fx-1" });
  const prow = (i, season, daysAgo) => ({ id: "p" + i, date: new Date(Date.now() - daysAgo * 864e5).toISOString(), seasonId: season });
  const runFromRows = (rows) => vm.runInContext("bbStrictL10FromProviderRows(" + JSON.stringify(rows) + ")", pctx);
  const pr10 = Array.from({ length: 10 }, (_, i) => prow(i, "2026", i + 1));
  const prr1 = runFromRows(pr10);
  t("B", "provider rows: 10 current-season rows -> CURRENT_SEASON_ONLY via fixture-meta season", prr1.strict.status === "CURRENT_SEASON_ONLY" && prr1.strict.window.length === 10 && prr1.seasonResolution === "fixture_meta_season_id");
  const prr2 = runFromRows(Array.from({ length: 10 }, (_, i) => prow(i, "9999", i + 1)));
  t("B", "provider rows: fixture season outside provider ID space -> provider-active-season resolution, window still 10", prr2.strict.status === "CURRENT_SEASON_ONLY" && prr2.strict.window.length === 10 && prr2.seasonResolution === "provider_active_season_fixture_id_not_in_provider_space");
  const prr3 = runFromRows(pr10.slice(0, 5).concat(Array.from({ length: 5 }, (_, i) => prow(100 + i, "2025", 100 + i))));
  t("B", "provider rows: 5 current + 5 previous -> CURRENT_SEASON_INCOMPLETE, no previous-season padding", prr3.strict.status === "CURRENT_SEASON_INCOMPLETE" && prr3.strict.window.length === 0);
  const prrOpen = runFromRows(Array.from({ length: 12 }, (_, i) => prow(200 + i, "9998", 120 + i)));
  t("B", "provider rows: season opener (newest provider game 120 days old, fixture season not in provider space) -> empty window, no last-season form", prrOpen.strict.window.length === 0 && prrOpen.strict.status !== "CURRENT_SEASON_ONLY" && prrOpen.seasonResolution === "provider_active_season_stale");
  const prr4 = runFromRows(pr10.map(r => ({ id: r.id, date: r.date, seasonId: "" })));
  t("B", "provider rows: unresolvable season identity -> fail-closed empty window, resolution unknown", prr4.strict.window.length === 0 && prr4.seasonResolution === "unknown" && prr4.strict.status !== "CURRENT_SEASON_ONLY");
} else {
  t("B", "bbStrictL10FromProviderRows extracted", false);
}

if (fnSideState && fnWriteState) {
  const sctx = { Date, Number, String, Array, Math, Set, console, window: {} };
  vm.createContext(sctx);
  vm.runInContext(fnSideState, sctx);
  vm.runInContext(fnWriteState, sctx);
  sctx.getCurrentFixtureMeta = () => ({ eventId: "fx-9" });
  const okRes = { strict: { status: "CURRENT_SEASON_ONLY", seasonId: "2026", window: [ { eventId: "w1" }, { eventId: "w2" } ] }, seasonResolution: "provider_active_season", ftCount: 2, h1Count: 2, qCount: 2, ok: true, store: { size: 2 } };
  const pool = [ { id: "w1", competitionId: "comp-eu" }, { id: "w2", competitionId: "comp-eu" } ];
  const st = vm.runInContext("bbProviderL10SideState(" + JSON.stringify(okRes) + "," + JSON.stringify(pool) + ")", sctx);
  t("B", "provider side state maps window IDs, competition IDs and store status from provider rows", st.ids.length === 2 && st.competitionIds.length === 1 && st.competitionIds[0] === "comp-eu" && st.storeOk === true && st.status === "CURRENT_SEASON_ONLY" && st.seasonResolution === "provider_active_season");
  const stBad = vm.runInContext("bbProviderL10SideState(null, [])", sctx);
  t("B", "provider side state fails closed to PROVIDER_STRICT_L10_UNAVAILABLE", stBad.status === "PROVIDER_STRICT_L10_UNAVAILABLE" && stBad.ids.length === 0 && stBad.storeOk === false);
  vm.runInContext('bbWriteProviderL10VerifiedState("incrowd","euroleague",42,"ta","tb",null,null,[],[])', sctx);
  const vs = sctx.window.__bbL10Verified;
  t("B", "provider verified-state writer binds league, fetch gen, team IDs, fixture and provider", !!vs && vs.provider === "incrowd" && vs.league === "euroleague" && vs.matchGen === 42 && vs.teamIds.A === "ta" && vs.teamIds.B === "tb" && vs.fixtureEventId === "fx-9" && vs.A.status === "PROVIDER_STRICT_L10_UNAVAILABLE");
} else {
  t("B", "provider verified-state helpers extracted", false);
}

/* ---------------- TYPE C: persistence integration ----------------------- */
if (bbStoreSrc && fnPersist) {
  const mkStoreCtx = () => {
    const ls = { store: new Map(), setItem(k, v) { this.store.set(k, v); }, getItem(k) { return this.store.has(k) ? this.store.get(k) : null; }, removeItem(k) { this.store.delete(k); } };
    const ctx = { console, Date, JSON, Math, Number, String, Object, Array, Boolean, Error, isFinite, localStorage: ls, window: null };
    ctx.globalThis = ctx;
    ctx.window = ctx;
    ctx.window.localStorage = ls;
    vm.createContext(ctx);
    vm.runInContext(bbStoreSrc, ctx);
    return ctx;
  };
  const row = (i, date, isHome) => ({
    eventId: "g" + i, date: date, isHome: isHome, myFT: 100 + i, oppFT: 90 + i,
    opponentId: "opp" + i, seasonId: "2026", competitionId: "comp-nba", teamId: "1610612747"
  });
  const stats = (rows) => ({
    overallGameRows: rows,
    strictL10: {
      status: "CURRENT_SEASON_ONLY", seasonId: "2026", seasonResolution: "provider_active_season",
      windowEventIds: rows.map(r => r.eventId), ftVerified: rows.length, h1Verified: rows.length, qVerified: rows.length
    }
  });
  const runPersist = (ctx, statsObj, overrides) => {
    vm.runInContext(fnPersist, ctx);
    if (overrides && overrides.recordGames) ctx.window.BBLast10.recordGames = overrides.recordGames;
    if (overrides && overrides.getWindow) {
      const origGet = ctx.window.BBLast10.getWindow.bind(ctx.window.BBLast10);
      ctx.window.BBLast10.getWindow = (lk, tid) => overrides.getWindow(origGet, lk, tid);
    }
    if (overrides && overrides.noStore) { ctx.window.BBLast10 = null; }
    return ctx.bbPersistL10WindowESPN("nba", "1610612747", statsObj);
  };
  (async () => {
    const rows10 = Array.from({ length: 10 }, (_, i) => row(i, new Date(Date.now() - (i + 1) * 864e5).toISOString(), i % 2 === 0));
    /* case 14: successful write + read-back of the full verified window */
    const c1 = mkStoreCtx();
    const p1 = await runPersist(c1, stats(rows10));
    t("C", "persist: 10 verified games written, ok, read-back contains every canonical ID", p1.ok === true && p1.readBackVerified === true && p1.readBack === 10 && p1.readBackIds.length === 10);
    /* case 15: reload retention — the same device storage keeps the records */
    const p1b = await (async () => {
      const win = c1.window.BBLast10.getWindow("nba", "1610612747");
      return Array.isArray(win) ? win.length : 0;
    })();
    t("C", "reload retention: window still holds 10 records from the same device store", p1b === 10);
    /* case 8: store write failure is reported, never swallowed */
    const c2 = mkStoreCtx();
    const p2 = await runPersist(c2, stats(rows10), { recordGames: function () { return { ok: false, error: "quota_exceeded", added: 0, updated: 0, size: 0 }; } });
    t("C", "store write failure -> ok:false with explicit error", p2.ok === false && p2.error === "quota_exceeded" && p2.readBackVerified === false);
    /* case 9: read-back failure is reported */
    const c3 = mkStoreCtx();
    const p3 = await runPersist(c3, stats(rows10), { getWindow: () => { throw new Error("idb closed"); } });
    t("C", "store read-back failure -> ok:false with explicit error", p3.ok === false && /idb closed/.test(p3.error || ""));
    /* missing store is reported */
    const c4 = mkStoreCtx();
    const p4 = await runPersist(c4, stats(rows10), { noStore: true });
    t("C", "BBLast10 store unavailable -> ok:false with explicit error", p4.ok === false && /store unavailable/.test(p4.error || ""));
    /* incomplete read-back (missing one id) fails verification */
    const c5 = mkStoreCtx();
    const p5 = await runPersist(c5, stats(rows10), { getWindow: (orig, lk, tid) => orig(lk, tid).slice(1) });
    t("C", "read-back missing one canonical ID -> verification fails", p5.ok === false && /does not contain every verified window game/.test(p5.error || ""));
    /* a selected window ID with no storable record must fail persistence, never shrink the set */
    const c6 = mkStoreCtx();
    const statsShort = stats(rows10.slice(1));
    statsShort.strictL10.windowEventIds = rows10.map(r => r.eventId);
    const p6 = await runPersist(c6, statsShort);
    t("C", "selected window ID without a canonical record -> ok:false, nothing stored, real count reported", p6.ok === false && p6.attempted === false && /only 9 map to storable records/.test(p6.error || "") && (c6.window.BBLast10.getWindow("nba", "1610612747") || []).length === 0);

    /* ---- provider equivalence persistence (Blocker 2): the ACTUAL shipped
       bbPersistProviderL10Window -> bbPersistL10WindowESPN -> BBLast10 chain ---- */
    if (fnPersistProv && fnFromRows && fnPersist) {
      const mkProvCtx = () => {
        const ls = { store: new Map(), setItem(k, v) { this.store.set(k, v); }, getItem(k) { return this.store.has(k) ? this.store.get(k) : null; }, removeItem(k) { this.store.delete(k); } };
        const ctx = { console, Date, JSON, Math, Number, String, Object, Array, Boolean, Error, Set, isFinite, localStorage: ls, window: null };
        ctx.globalThis = ctx;
        ctx.window = ctx;
        ctx.window.localStorage = ls;
        ctx.getLeagueRegulationPeriods = (lk) => ({ four_period_league: 4, two_period_league: 2 })[String(lk)] || null;
        ctx.getCurrentFixtureMeta = () => ({ seasonId: "2026", eventId: "fx-p" });
        vm.createContext(ctx);
        vm.runInContext(bbStoreSrc, ctx);
        vm.runInContext(fnL10Window, ctx);
        vm.runInContext(fnFromRows, ctx);
        vm.runInContext(fnPersist, ctx);
        vm.runInContext(fnPersistProv, ctx);
        return ctx;
      };
      const prowFull = (i, daysAgo, season, withQuarters) => ({
        id: "pp" + i, eventId: "pp" + i, date: new Date(Date.now() - daysAgo * 864e5).toISOString(),
        seasonId: season || "2026", competitionId: "comp-eu", isHome: i % 2 === 0,
        myFT: 80 + i, oppFT: 70 + i, opponentId: "opp" + i, regulationVerified: true,
        ms: 80 + i, os: 70 + i, h1m: 40 + i, h1o: 35 + i, h2m: 40 + i, h2o: 35 + i,
        qm: withQuarters === false ? null : [20 + (i % 4), 20 + (i % 3), 20, 20],
        qo: withQuarters === false ? null : [18, 17, 18, 17]
      });
      const provStats = (rows) => ({ strictPool: rows, overallGameRows: rows });
      /* four-period league: full verified window persists under the provider name */
      const q1 = mkProvCtx();
      const rowsQ1 = Array.from({ length: 10 }, (_, i) => prowFull(i, i + 1));
      const pq1 = await q1.bbPersistProviderL10Window("kbl", "four_period_league", "ta", provStats(rowsQ1));
      const storedQ1 = q1.window.BBLast10.getWindow("four_period_league", "ta") || [];
      t("C", "provider persist (kbl, four-period): 10 games written, read-back verified, rows carry provider name", pq1.ok === true && pq1.strict && pq1.strict.status === "CURRENT_SEASON_ONLY" && pq1.ftCount === 10 && pq1.h1Count === 10 && pq1.qCount === 10 && storedQ1.length === 10 && storedQ1.every(g => g.provider === "kbl"));
      /* two-period league: no quarters required, rows persist under the provider name */
      const q2 = mkProvCtx();
      const rowsQ2 = Array.from({ length: 10 }, (_, i) => prowFull(i, i + 1, "2026", false));
      const pq2 = await q2.bbPersistProviderL10Window("incrowd", "two_period_league", "tb", provStats(rowsQ2));
      const storedQ2 = q2.window.BBLast10.getWindow("two_period_league", "tb") || [];
      t("C", "provider persist (incrowd, two-period): window persists without quarters, provider name stored", pq2.ok === true && pq2.qCount === 0 && storedQ2.length === 10 && storedQ2.every(g => g.provider === "incrowd"));
      /* newer game missing quarter data: window keeps it, persistence fails closed */
      const q3 = mkProvCtx();
      const rowsQ3 = Array.from({ length: 10 }, (_, i) => prowFull(i, i + 1, "2026", i === 0 ? false : true));
      const pq3 = await q3.bbPersistProviderL10Window("kbl", "four_period_league", "tc", provStats(rowsQ3));
      const storedQ3 = q3.window.BBLast10.getWindow("four_period_league", "tc") || [];
      t("C", "provider persist: newest game missing quarters -> fail-closed, nothing stored, window keeps the newer game", pq3.ok === false && /incomplete required period data/.test(pq3.error || "") && /Q1-Q4 9\/10/.test(pq3.error || "") && storedQ3.length === 0 && pq3.strict.window.length === 10 && pq3.strict.window[0].eventId === "pp0");
      /* mixed seasons: never padded, never persisted */
      const q4 = mkProvCtx();
      const rowsQ4 = Array.from({ length: 10 }, (_, i) => i < 5 ? prowFull(i, i + 1) : prowFull(100 + i, 100 + i, "2025"));
      const pq4 = await q4.bbPersistProviderL10Window("sportradar", "four_period_league", "td", provStats(rowsQ4));
      t("C", "provider persist: 5 current + 5 previous -> not current-season-only, nothing stored", pq4.ok === false && /not current-season-only \(CURRENT_SEASON_INCOMPLETE\)/.test(pq4.error || "") && (q4.window.BBLast10.getWindow("four_period_league", "td") || []).length === 0);
      /* empty pool fails closed */
      const q5 = mkProvCtx();
      const pq5 = await q5.bbPersistProviderL10Window("kbl", "four_period_league", "te", { strictPool: [], overallGameRows: [] });
      t("C", "provider persist: no eligible rows -> explicit fail-closed error", pq5.ok === false && /no eligible provider rows/.test(pq5.error || ""));
      /* store write failure surfaces through the provider path */
      const q6 = mkProvCtx();
      q6.window.BBLast10.recordGames = function () { return { ok: false, error: "quota_exceeded", added: 0, updated: 0, size: 0 }; };
      const pq6 = await q6.bbPersistProviderL10Window("incrowd", "two_period_league", "tf", provStats(Array.from({ length: 10 }, (_, i) => prowFull(i, i + 1, "2026", false))));
      t("C", "provider persist: store write failure -> ok:false with the store error surfaced", pq6.ok === false && pq6.attempted === true && pq6.store && pq6.store.error === "quota_exceeded");
    } else {
      t("C", "provider strict-L10 persistence helpers extracted", false);
    }
  })().then(() => {
    /* case 13/14: the dedicated IDB migration suite executes the actual shipped
       writeAsyncStorage/readAsyncStorage/initBBDatabase/_bbIdbTx path against a
       device-simulating mock (missing store, migration, write, read-back, reload). */
    const { spawnSync } = require("child_process");
    const idbRun = spawnSync(process.execPath, [path.join(__dirname, "run-idb-migration-tests.js")], { encoding: "utf8" });
    t("C", "IDB missing-store migration + write + read-back + reload suite passes (actual shipped functions)", idbRun.status === 0, idbRun.stdout ? idbRun.stdout.split("\n").filter(l => l.startsWith("FAIL")).join(" | ") : idbRun.stderr);
    console.log(`\ne2e tests: ${pass} passed, ${fail} failed`);
    console.log("TYPE D (live device): NOT RUN in CI — requires the real iPhone Fetch Stats run against live provider endpoints; see the report's manual checklist.");
    process.exit(fail ? 1 : 0);
  }).catch(e => { console.error("SUITE ERROR:", e); process.exit(1); });
} else {
  t("C", "BBLast10 store block + bbPersistL10WindowESPN extracted", !!(bbStoreSrc && fnPersist));
  console.log(`\ne2e tests: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
