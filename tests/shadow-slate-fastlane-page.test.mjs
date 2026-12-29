import fs from "node:fs";
const html = fs.readFileSync("index.html", "utf8");
let pass = 0, fail = 0;
function ok(name, condition) { if (condition) pass++; else { fail++; console.error("FAIL:", name); } }
function block(start, end) { const a = html.indexOf(start), b = a < 0 ? -1 : html.indexOf(end, a); return a < 0 ? "" : html.slice(a, b < 0 ? html.length : b); }
const importFn = block("function apReadyRowOk", "function apSeedShadowGamesForDay");
const seedFn = block("function apSeedShadowGamesForDay", "async function apLoadShadowFastDay");
const fetchFn = block("async function apLoadShadowFastDay", "async function apProcessShadowFastQueue");
const processFn = block("async function apProcessShadowFastQueue", "function apShadowSlatePicksFor");
const run = block("async function runLoop(fresh)", "function pauseRun()");
const predict = block("async function predictOne(g)", "async function apFinishGame");
ok("verified rows are checked for event identity, role, kickoff and snapshot hash", importFn.includes("eventIdentityVerified !== true") && importFn.includes("roleA") && importFn.includes("capturedMs < eventMs") && importFn.includes("snapshotHashValid"));
ok("only the selected local calendar day is shown", seedFn.includes("localDay !== String(dayKey)"));
ok("games are seeded from precomputed fixture metadata and selected league", seedFn.includes("fm.cloudbetEventId") && seedFn.includes("selectedByNorm") && seedFn.includes("__shadowFastCandidate"));
ok("the finished file is used, never the route that reads every record of the day in one request", fetchFn.includes("window.bbReady.pull(false)") && !html.includes('bbALVaultFetch("shadow?"'));
ok("fast queue uses the shared shadow reuse path", processFn.includes("await predictOne(g)") && processFn.includes("precomputed shadow game populated"));
ok("fast queue precedes sequential league fixture discovery", run.indexOf("apSeedShadowGamesForDay(dk)") >= 0 && run.indexOf("apProcessShadowFastQueue(dk)") < run.indexOf("for (var i = 0; i < S.cfg.leagues.length"));
ok("the day lookup runs beside discovery and is bounded", run.includes("apLoadShadowFastDay(dk).then(") && !run.includes("await withTimeout(apLoadShadowFastDay(dk)") && run.includes("withTimeout(_shadowRemoteP, 3e3)"));
ok("Auto Parley no longer waits for a full learner vault restore", !run.includes("await apEnsureShadowVaultReady()"));
ok("tracked/shadow cache branches are before fixture discovery and stats fetching", predict.indexOf("apSavedPredictionFor(g)") >= 0 && predict.indexOf("apSavedPredictionFor(g)") < predict.indexOf("if (!hasFixture(g.league, g.value))"));
/* the real functions, with made-up rows */
const cut = (n) => { const i = html.search(new RegExp("(async )?function " + n + "\\(")); for (let e = html.indexOf("}", i); e > 0; e = html.indexOf("}", e + 1)) { const t = html.slice(i, e + 1); try { new Function("return (" + t + ")"); return t; } catch (_e) {} } throw new Error(n); };
const load = (names, env, pre) => new Function(...Object.keys(env), (pre || "") + "\n" + names.map(cut).join("\n") + "\nreturn { " + names.join(", ") + " };")(...Object.values(env));
{ const now = Date.now(), H = 36e5, row = (x = {}) => Object.assign({ id: "b1", shadowSlate: true, league: "nba", eventDateMs: now + 5 * H, capturedAtMs: now - H, eventDateVerified: true, eventIdentityVerified: true, roleA: "home", originalPredictionIntegrity: "VERIFIED", originalPredictionSnapshot: { ok: 1 }, homeTeam: "A", awayTeam: "B", eventId: "9", markets: [{ marketKey: "ft", line: 150.5 }] }, x);
  const S = { cfg: { leagues: ["nba"] }, games: {} }; let rows = [], pulls = []; const w = { __bbALState: { batches: [] }, __bbALBridge: { sealCompact() {}, snapshotHashValid: (s) => !!(s && s.ok) }, bbReady: { pull: async (x) => { pulls.push(x); } } };
  const F = load(["apShadowHasLine", "apReadyRowOk", "apSeedShadowGamesForDay", "apLoadShadowFastDay"], { window: w, S, apSavedRows: () => rows, apLeagueKey: String, bbIsExcludedWomenLeague: () => false, getLocalDateKeyFromISO: (i) => i.slice(0, 10), apFindSameGame: () => null, leagueLabel: String, apSameTeams: () => true, apToDay: () => true, apShadowSlatePicksFor: () => ({}), apReadyGames: () => [1, 2], bbALSealOriginalPredictionSnapshot() {} });
  ok("a good ready row is taken", F.apReadyRowOk(row()) === true);
  const bad = [{ shadowSlate: false }, { id: "" }, { markets: [{ marketKey: "ft", line: null }] }, { eventDateVerified: false }, { eventIdentityVerified: false }, { homeAwayReversedWarning: true }, { roleA: "unknown" }, { eventDateMs: now - 1 }, { capturedAtMs: now + 6 * H }, { originalPredictionIntegrity: "X" }, { originalPredictionSnapshot: {} }];
  ok("a row with one thing wrong is not taken", bad.every((x) => F.apReadyRowOk(row(x)) === false));
  rows = [row(), row({ id: "b2", eventId: "10", eventDateMs: now + 5 * H + 864e5 }), row({ id: "b3", eventId: "11", league: "wnba" })]; const day = new Date(now + 5 * H).toISOString().slice(0, 10);
  ok("only the games of the chosen day and league are shown", F.apSeedShadowGamesForDay(day) === 1 && Object.keys(S.games).join() === "nba|9" && S.games["nba|9"].shadowBatchId === "b1");
  ok("the finished file is asked for once and the number of games comes back", (await F.apLoadShadowFastDay(day)) === 2 && pulls.length === 1 && pulls[0] === false); }
console.log("Shadow-first Auto Parley page tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
