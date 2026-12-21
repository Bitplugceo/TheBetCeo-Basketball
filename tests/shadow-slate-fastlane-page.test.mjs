import fs from "node:fs";
const html = fs.readFileSync("index.html", "utf8");
let pass = 0, fail = 0;
function ok(name, condition) { if (condition) pass++; else { fail++; console.error("FAIL:", name); } }
function block(start, end) { const a = html.indexOf(start), b = a < 0 ? -1 : html.indexOf(end, a); return a < 0 ? "" : html.slice(a, b < 0 ? html.length : b); }
const importFn = block("function apImportShadowFastRows", "function apSeedShadowGamesForDay");
const seedFn = block("function apSeedShadowGamesForDay", "async function apLoadShadowFastDay");
const fetchFn = block("async function apLoadShadowFastDay", "async function apProcessShadowFastQueue");
const processFn = block("async function apProcessShadowFastQueue", "async function apEnsureShadowVaultReady");
const run = block("async function runLoop(fresh)", "function pauseRun()");
const predict = block("async function predictOne(g)", "/* AP-REUSE-TRACKED-V1 19 Dec 2026");
ok("shadow-first Auto Parley patch marker exists", html.includes("BB-AP-SHADOW-FIRST-V1"));
ok("verified rows are checked for event identity, role, kickoff and snapshot hash", importFn.includes("eventIdentityVerified !== true") && importFn.includes("roleA") && importFn.includes("capturedMs < eventMs") && importFn.includes("snapshotHashValid"));
ok("only selected local calendar day is imported", importFn.includes("getLocalDateKeyFromISO") && seedFn.includes("localDay !== String(dayKey)"));
ok("games are seeded from precomputed fixture metadata and selected league", seedFn.includes("fm.cloudbetEventId") && seedFn.includes("selectedByNorm") && seedFn.includes("__shadowFastCandidate"));
ok("Worker lookup requests only the selected day index", fetchFn.includes('bbALVaultFetch("shadow?from="') && fetchFn.includes("apShadowLocalDayBounds"));
ok("fast queue uses the shared shadow reuse path", processFn.includes("await predictOne(g)") && processFn.includes("precomputed shadow game populated"));
ok("fast queue precedes sequential league fixture discovery", run.indexOf("apSeedShadowGamesForDay(dk)") >= 0 && run.indexOf("apProcessShadowFastQueue(dk)") < run.indexOf("for (var i = 0; i < S.cfg.leagues.length"));
ok("Worker lookup is bounded; ordinary discovery does not wait indefinitely", run.includes("withTimeout(apLoadShadowFastDay(dk), 4500)") && run.includes("ordinary discovery continues without waiting"));
ok("Auto Parley no longer waits for a full learner vault restore", !run.includes("await apEnsureShadowVaultReady()"));
ok("tracked/shadow cache branches are before fixture discovery and stats fetching", predict.indexOf("apTrackedPicksFor(g)") < predict.indexOf("if (!hasFixture(g.league, g.value))") && predict.indexOf("apShadowSlatePicksFor(g)") < predict.indexOf("if (!hasFixture(g.league, g.value))"));
console.log("Shadow-first Auto Parley page tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
