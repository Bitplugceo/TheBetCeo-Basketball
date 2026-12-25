/* Phase 5 batch A: audit Issues 244-261, on the real functions cut out of index.html. Made-up data only.
   Run: node tests/phase5-a.test.mjs */
import fs from "fs"; import vm from "vm";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
const ok = (name, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } };
const seg = (from, to) => { const a = html.indexOf(from); if (a < 0) throw new Error("not found: " + from); const b = to ? html.indexOf(to, a + from.length) : html.length; if (b < 0) throw new Error("end not found: " + to); return html.slice(a, b); };
const run = (code, ctx = {}) => { const c = vm.createContext(Object.assign({ console }, ctx)); vm.runInContext(code, c); return c; };

/* 244: a second learned change keeps the first trial (the two added snippets, run as written) */
{
  const openLine = seg("const openTrial =", "\ncanaries[scopeKey] = {");
  const merge = seg("canaries[scopeKey].promotions = openTrial", "\nlocalStorage.setItem(\"BB_TUNER_CANARIES\"");
  const trial = (canaries, proposal) => { const scopeKey = "nba"; eval(openLine + "\ncanaries[scopeKey] = { resolved: false, promotions: proposal.promotions.map(p => ({ ...p })) };\n" + merge); return canaries[scopeKey].promotions; };
  let c = {};
  let p = trial(c, { promotions: [{ key: "ft", old: 6, oldVerifiedAt: "t1", value: 7 }] });
  p = trial(c, { promotions: [{ key: "h1", old: 4.5, value: 5 }] });
  ok("244 different settings both stay on trial", p.length === 2 && p.find(x => x.key === "ft").old === 6 && p.find(x => x.key === "h1").old === 4.5, p);
  c = {}; trial(c, { promotions: [{ key: "ft", old: 6, oldVerifiedAt: "t1", value: 7 }] });
  p = trial(c, { promotions: [{ key: "ft", old: 7, oldVerifiedAt: "t2", value: 7.5 }] });
  ok("244 same setting keeps the first before value", p.length === 1 && p[0].old === 6 && p[0].oldVerifiedAt === "t1" && p[0].value === 7.5, p);
  c = { nba: { resolved: true, promotions: [{ key: "ft", old: 6, value: 7 }] } };
  p = trial(c, { promotions: [{ key: "h1", old: 4.5, value: 5 }] });
  ok("244 a new change after a finished trial stands alone", p.length === 1 && p[0].key === "h1", p);
}

/* 245: the all-time count is gone from both places */
ok("245 rebuildTrackerStats does not count the lifetime", !seg("function rebuildTrackerStats()", "function repairMisclassifiedNoPlayTrackedPicks").includes("bbTrackerLifetimeAggregate"));
ok("245 summary snapshot has no lifetime fields", !/lifetime|_meta/.test(seg("function bbTrackerSummarySnapshot()", "function bbRenderTrackerSummaryHeader")));

/* 246: the learner figure keeps moving the right way at 14, 15, 16 */
{
  const c = run(seg("function getEmpiricalPriorWinRate", "const TRACKER_SIGNAL_SNAPSHOT_KEY") + seg("function computeTrackerSignalBuckets", "function getTrackerPosteriorWinProbFromSnapshot"));
  const post = (n, wins) => { const picks = []; for (let i = 0; i < 40; i++) picks.push({ league: "nba", marketKey: "ft", side: "over", resultStatus: i < 20 ? "win" : "loss" }); for (let i = 0; i < n; i++) picks.push({ league: "nba", marketKey: "h1", side: "over", resultStatus: i < wins ? "win" : "loss" }); return c.computeTrackerSignalBuckets(picks)["nba|h1|over"].posterior; };
  const w14 = post(14, 14), w15 = post(15, 15), w16 = post(16, 16), l14 = post(14, 0), l15 = post(15, 0);
  ok("246 wins keep raising the figure past 15", w14 < w15 && w15 < w16 && Math.abs(w15 - 0.8355) < 0.001, [w14, w15, w16]);
  ok("246 losses keep lowering the figure past 15", l15 < l14 && Math.abs(l15 - 0.1645) < 0.001, [l14, l15]);
  ok("246 50 of 50 is no longer a certain 1", post(50, 50) < 1 && Math.abs(post(50, 50) - 0.9529) < 0.001, post(50, 50));
}

/* 247: the impact card reads the saved advice */
{
  const c = run(seg("function labelFromKeyMap", "function getTrackedPickEdgeBucketLabel") + seg("function getTrackerImpactKeyFromPickLike", "function getLatestSeenLineForTrackedPick"));
  const k = (reasons, extra = {}) => c.getTrackerImpactKeyFromPickLike({ trackerSoftInfluence: { action: "soft_grade_only", reasons }, ...extra });
  ok("247 strong / weak / would-block / none each have their own group",
    c.getTrackerImpactLabel(k(["tracker strong market"])) === "Strong market" &&
    c.getTrackerImpactLabel(k(["tracker weak market"])) === "Weak market" &&
    c.getTrackerImpactLabel(k(["tracker weak market", "tracker no-play block"])) === "Would have been blocked" &&
    c.getTrackerImpactLabel(k([])) === "No tracker note" &&
    c.getTrackerImpactLabel(k([], { lockRestricted: true })) === "Lock restricted");
}

/* 248: a refused archive record is said to be not archived */
{
  const s = seg("const permanent = failRes.filter(bbArchivePermanentFailure);", "const transientFails");
  ok("248 alert and log say not archived, with signatures", s.includes("were not archived. The picks themselves stay in the tracker") && s.includes("signatures: deadSigs") && !/dead-letter|set aside/.test(s), s);
}

/* 249: the hidden injury boxes are gone, the two functions stay empty */
ok("249 no injury box markup, style or colour", !/class="injury-box"|id="injuryBox|\.injury-box|inj-title|--injury-title/.test(html));
ok("249 hide/render are empty functions", html.includes("function hideInjuryBox() {}") && html.includes("function renderInjuryBox() {}"));
ok("249 applyAvailabilityLayer no longer fills the boxes", !seg("function applyAvailabilityLayer()", "const FIELD_GROUPS").includes("renderInjuryBox"));

/* 250 + 259: Predict clears the auto-continue note; the unreachable league branch is gone */
{
  const s = seg("$(\"apStart\").addEventListener(\"click\"", "$(\"apPause\")");
  ok("250 a hand-started run clears chkNote", s.indexOf("apAskNotifyOnce();") >= 0 && s.indexOf("ctx.chkNote = \"\";") > s.indexOf("apAskNotifyOnce();"), s);
  ok("259 no unreachable openLeagues branch in the Predict click", !s.includes("openLeagues"), s);
}

/* 251: handicap and second half are tested and shown, winner is not */
ok("251 threshold buckets", html.includes("const thresholdBuckets = [ \"ft\", \"h1\", \"h2\", \"team\", \"h1team\", \"handicap\", \"quarter\", \"qext\" ];"));
ok("251 family rows", html.includes("const famRows = [ \"ft\", \"h1\", \"h2\", \"team\", \"h1team\", \"handicap\", \"quarter\", \"qext\" ].map(k => {"));

/* 252: whole-number lines give OVER the half point on hq, lq and Winner & Total; UNDER stays */
{
  const ctx = {
    window: { __bbTypedWhole: {}, __bbUnifiedMarketSimulation: { ok: true } },
    bbApplyUnifiedSimulationToPick: t => { t.winProbability = 0.7; t.pushProbability = 0; },
    bbVerifyUnifiedSimulationProvenance: () => ({ ok: true }),
    bbStrictFinite: v => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)),
    bbHcpFixture: () => "fix1",
    bbBufferStashRecord: () => null,
    bbBufferSimTrial: () => ({ winProbability: 0.7, pushProbability: 0 }),
    bbEvalForPick: () => ({ ok: true, pick: "OVER 55.5", p: 0.7, threshold: 2 }),
    bbSetFinalConfidenceGrade: () => {}, resolveConfidenceGradeFromWinProbability: () => "B",
    bbConditionalWinProbability: (w) => w, bbApplyOwnHandicapLine: () => false
  };
  const c = run(seg("const BB_BUFFER_MARKETS", "function bbBufferLadderOf"), ctx);
  const typed = (id, whole) => { ctx.window.__bbTypedWhole = { [id]: { fixture: "fix1", whole, used: whole + 0.5 } }; };
  typed("hqMarket", 56);
  let p = { marketKey: "hq", pick: "OVER 56.5", line: 56.5, displayLineUsed: 56.5, edge: 3 };
  c.bbApplyMainLines([p], "nba");
  ok("252 highest quarter OVER 56.5 -> 55.5", p.line === 55.5 && p.pick === "OVER 55.5" && p.edge === 4, p);
  typed("lqMarket", 49);
  p = { marketKey: "lq", pick: "OVER 49.5", line: 49.5, displayLineUsed: 49.5, edge: 3 };
  c.bbApplyMainLines([p], "nba");
  ok("252 lowest quarter OVER 49.5 -> 48.5", p.line === 48.5 && p.pick === "OVER 48.5", p);
  typed("hqMarket", 56);
  p = { marketKey: "hq", pick: "UNDER 56.5", line: 56.5, displayLineUsed: 56.5, edge: 3 };
  c.bbApplyMainLines([p], "nba");
  ok("252 UNDER stays on the .5 line above", p.line === 56.5 && p.pick === "UNDER 56.5", p);
  typed("ftMarket", 167);
  p = { marketKey: "w_ou", pick: "TEAM B & OVER", line: 167.5, edge: 3, winProbability: 0.6, pushProbability: 0, whyPick: "" };
  const half = c.bbApplyMainLines([p], "euroleague");
  ok("252 Winner & Total OVER 167.5 -> 166.5", half === 1 && p.line === 166.5 && p.edge === 4 && /OVER takes 166\.5/.test(p.whyPick), p);
  p = { marketKey: "w_ou", pick: "TEAM B & UNDER", line: 167.5, edge: 3, winProbability: 0.6 };
  c.bbApplyMainLines([p], "euroleague");
  ok("252 Winner & Total UNDER stays", p.line === 167.5, p);
}

/* 253: two typed matches get two different fixture names */
{
  let typed = ["Real Madrid", "Baskonia"];
  const document = { getElementById: id => id === "leagueSelect" ? { value: "acb" } : id === "fixtureSelect" ? { options: [{ textContent: "- Select match -", value: "", dataset: {} }], selectedIndex: 0 } : id === "teamAName" ? { value: typed[0] } : id === "teamBName" ? { value: typed[1] } : null };
  const c = run(seg("function bbEngineDiagnosticContext()", "function bbClassifyEngineDiagnostic"), { document });
  const first = c.bbEngineDiagnosticContext().fixture;
  typed = ["Unicaja", "Murcia"];
  const second = c.bbEngineDiagnosticContext().fixture;
  ok("253 typed matches are named, not \"||\"", first === "real madrid|baskonia" && second === "unicaja|murcia", [first, second]);
}

/* 254: the loss hot spot speaks of the loss rate */
ok("254 loss rate wording", html.includes("\"Loss rate is statistically above the overall \" + Math.round(overallLossRate * 100)") && !html.includes("Win rate is statistically below"));

/* 255: the game score is kept when Team A is away and found by name */
ok("255 gameScore uses bbTeamAIsAway", seg("const bbTeamAIsAway", "pick.gameScore =").includes("if (isTeamAHome || bbTeamAIsAway) {") && !html.includes("const _awayIsA"));

/* 256: no known score is not overtime */
{
  const ctx = {
    bbStrictFinite: v => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)),
    getLeagueRegulationPeriods: () => 4, normalizeLeagueKey: x => x, g_bbLiveQ: new Map()
  };
  const c = run(seg("function parseClockToSeconds", "const g_bbLiveQ") + seg("function bbLiveEffectivePeriod", "function bbLiveNormalizeInfo") + seg("function bbLiveNormalizeInfo", "function bbLiveOvertimeLabel") + seg("function bbLiveOvertimeLabel", "function bbLiveInterpolatedInfo"), ctx);
  const at = (period, homeScore, awayScore) => c.bbLiveClockText({ league: "nba", period, clock: "0:00", homeScore, awayScore });
  ok("256 unknown scores end plainly", at(4, null, null) === "Ended" && at(4, "", "") === "Ended" && at(5, null, null) === "Ended", [at(4, null, null), at(5, null, null)]);
  ok("256 level scores still go to overtime", at(4, 100, 100) === "Ended going to OT" && at(4, 0, 0) === "Ended going to OT" && at(4, 101, 100) === "Ended");
}

/* 257: no thin tier, no anchor steps, no dead setting */
{
  const c = run(seg("function getSampleTier(...arrays)", "function finiteCount"), {
    bbStrictFinite: v => typeof v === "number" && Number.isFinite(v),
    BB_PROTECTED_EDGE_POLICY: { recentForm: { minValid: 5 } }
  });
  const tier = n => c.getSampleTier(Array(n).fill(100), Array(n).fill(100));
  ok("257 4 games insufficient, 5 and 6 full, never thin", tier(4) === "insufficient" && tier(5) === "full" && tier(6) === "full");
  ok("257 anchor steps and thin penalty are gone", !/anchorProjection|h2hTierThinPenalty|aScoredSampleSize/.test(html));
  ok("257 projection-only flags are false", html.includes("ftProjectionOnly: false,") && html.includes("h1ProjectionOnly: false,"));
}

/* 258: the two live clocks write null */
ok("258 both dead _expiredAt choices are null", (html.match(/_expiredAt: null/g) || []).length >= 2 && !html.includes("_expiredAt: existing && existing.period === period"));

/* 260: recovered games keep every period */
{
  const c = run(
    "const norm = v => String(v || \"\").toLowerCase();\n" +
    seg("const histValidScore", "function histBatchId") +
    seg("function histEventRow(ev)", "async function recoverHistoricalLedger"),
    { getLeagueRegulationPeriods: league => league === "ncaa" ? 2 : 4 });
  const ev = (a, b, league = "nba") => ({ teamA: "Alpha", teamB: "Beta", league, eventId: "e1", eventDateMs: 1700000000000, markets: { team_a: { value: a.reduce((s, v) => s + v, 0) }, team_b: { value: b.reduce((s, v) => s + v, 0) } }, finalPeriods: { a, b } });
  let r = c.histEventRow(ev([25, 25, 25, 29], [20, 21, 22, 23]));
  ok("260 all periods filled", r.row && r.row.periodDataStatus.join(",") === "H1,H2,Q1,Q2,Q3,Q4" && r.row.h2h === 54 && r.row.h2a === 45 && r.row.q3h === 25 && r.row.q4a === 23, r);
  r = c.histEventRow(ev([25, 25, 25, 29, 10], [20, 21, 22, 23, 10]));
  ok("260 overtime does not change the second half", r.row && r.row.h2h === 54 && r.row.h2a === 45 && r.row.ot === true, r);
  r = c.histEventRow(ev([40, 44], [35, 40], "ncaa"));
  ok("260 college halves, no quarters", r.row && r.row.h1h === 40 && r.row.h2h === 44 && r.row.q1h === null, r);
  const bad = ev([25, 25, 25, 29], [20, 21, 22, 23]); bad.markets.team_a.value = 999;
  ok("260 a wrong sum is still refused", c.histEventRow(bad).row === null);
}

/* 261: a refusal from the server is not a legacy server */
{
  let answer = null;
  const ctx = {
    BB_TK3_BASE: "/v3", getTrackerHeaders: () => ({}),
    g_bbTk3Stats: { manifestFetches: 0 }, g_bbTk3Mode: null, g_bbTk3Manifest: null, g_bbTk3ServerTomb: null,
    fetchTrackerJson: async () => answer
  };
  const c = run(seg("async function bbTk3GetManifest()", "async function bbTk3DetectMode"), ctx);
  answer = { res: { ok: false, status: 503 }, data: { ok: false } };
  let threw = "";
  try { await c.bbTk3GetManifest(); } catch (e) { threw = e.message; }
  ok("261 a 503 throws a fetch error and sets no legacy mode", /fetch of the server's list of picks failed: HTTP 503/.test(threw) && !c.g_bbTk3Mode, [threw, c.g_bbTk3Mode]);
  answer = { res: { ok: true, status: 200 }, data: { v: 3, notMigrated: true } };
  const legacy = await c.bbTk3GetManifest();
  ok("261 notMigrated still means legacy", legacy === null && c.g_bbTk3Mode === "legacy", c.g_bbTk3Mode);
  c.g_bbTk3Mode = null;
  answer = { res: { ok: true, status: 200 }, data: { v: 3, chunks: {}, tomb: [] } };
  const v3 = await c.bbTk3GetManifest();
  ok("261 a good manifest means v3", !!v3 && c.g_bbTk3Mode === "v3", c.g_bbTk3Mode);
  ok("261 push refuses to go the old way when the mode is unknown",
    seg("async function pushTrackerStateToServer", "if (g_bbTk3Mode === \"v3\")").includes("if (!g_bbTk3Mode && !isExit) throw new Error(\"fetch of the server's list of picks failed\");"));
}

console.log("phase5-a: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
