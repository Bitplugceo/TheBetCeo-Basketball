/* LOCKED NOTES of the second round: LOCKED #1523 (issue 818) */
import fs from "node:fs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
function ok(name, condition) { if (condition) pass++; else { fail++; console.error("FAIL:", name); } }
const dayCss = html.slice(html.indexOf("#apDayMenu{"), html.indexOf("#apDayMenu button{"));
const dayHandlers = html.slice(html.indexOf("function positionApDayMenu()"), html.indexOf('$("apSettingsBtn").addEventListener'));
const reuseFn = html.slice(html.indexOf("function apShadowSlatePicksFor(g, show)"), html.indexOf("function pendingFor(dk)"));
const usable = html.slice(html.indexOf("function apRowUsable(b, now)"), html.indexOf("function apReadyGames(dayKey)"));
const predictStart = html.indexOf("async function predictOne(g)");
const predictEnd = html.indexOf("async function apFinishGame", predictStart);
const predictFn = html.slice(predictStart, predictEnd);
ok("unmapped-competition paragraph removed from the UI", !html.includes("Cloudbet competitions not mapped to your league registry:"));
ok("unmapped competitions remain in debug logging", html.includes("Cloudbet competitions are not mapped to the engine league registry"));
ok("date menu uses fixed viewport positioning and top-level stacking", dayCss.includes("position:fixed") && dayCss.includes("z-index:2147483000"));
ok("date menu is moved into document.body before opening", dayHandlers.includes("document.body.appendChild(menu)"));
ok("date menu coordinates are clamped inside the viewport", dayHandlers.includes("getBoundingClientRect()") && dayHandlers.includes("vw - mw - 8") && dayHandlers.includes("vh - mh - 8"));
ok("date menu repositions on scroll and resize", dayHandlers.includes('addEventListener("resize", positionApDayMenu') && dayHandlers.includes('addEventListener("scroll", positionApDayMenu'));
ok("only sealed shadow predictions with a market line can be reused", reuseFn.includes("!apRowUsable(b, now)") && usable.includes("b.shadowSlate === true && !apShadowHasLine(b)") && usable.includes("window.__bbALBridge.snapshotHashValid"));
ok("shadow reuse requires exact league, team, kickoff and pregame identity", usable.includes("b.eventIdentityVerified !== true") && reuseFn.includes("apSameTeams(g.home, g.away, b.homeTeam, b.awayTeam)") && reuseFn.includes("Math.abs(be0 - ko) > 2 * 36e5"));
ok("shadow reuse is time-bounded to the 36-hour shadow horizon", usable.includes("now - made <= AP_READY_AGE") && html.includes("var AP_READY_AGE = 36 * 36e5;"));
ok("Auto Parley tries the saved prediction before full fixture/stat loading", predictFn.indexOf("apSavedPredictionFor(g)") >= 0 && predictFn.indexOf("apSavedPredictionFor(g)") < predictFn.indexOf('if (!hasFixture(g.league, g.value))'));
ok("Auto Parley never waits for a full learner vault restore", !html.includes("apEnsureShadowVaultReady") && html.includes("snapshotHashValid: bbALSnapshotHashValid"));
/* the real functions, with one thing wrong at a time */
{ const cut = (n) => { const i = html.indexOf("function " + n + "("); for (let e = html.indexOf("}", i); e > 0; e = html.indexOf("}", e + 1)) { const t = html.slice(i, e + 1); try { new Function("return (" + t + ")"); return t; } catch (_e) {} } throw new Error(n); }, H = 36e5, now = Date.now(); let rows = [];
  const env = { apSavedRows: () => rows, apForgottenAt: () => 0, startMs: (g) => g.at, apLeagueKey: String, apShadowNormalizeId: (x) => String(x || ""), apSameTeams: (a, b, c, d) => a === c && b === d, AP_READY_AGE: 36 * H, engineRule: { tag: () => "r" }, window: { __bbALBridge: { snapshotHashValid: (s) => !!(s && s.ok) } } };
  const ask = new Function(...Object.keys(env), ["apShadowHasLine", "apRowUsable", "apShadowSlatePicksFor"].map(cut).join("\n") + "\nreturn apShadowSlatePicksFor;")(...Object.values(env)), g = { league: "nba", value: "1", at: now + 5 * H, home: "Alpha", away: "Beta" };
  const row = (x = {}) => Object.assign({ id: "b", shadowSlate: true, league: "nba", eventId: "1", homeTeam: "Alpha", awayTeam: "Beta", eventDateMs: now + 5 * H, capturedAtMs: now - H, rule: "r", eventDateVerified: true, eventIdentityVerified: true, roleA: "home", originalPredictionIntegrity: "VERIFIED", originalPredictionSnapshot: { ok: true }, markets: [{ marketKey: "ft", pick: "OVER 150.5", line: 150.5 }] }, x);
  const bad = { "no line": { markets: [{ marketKey: "ft", pick: "OVER", line: null }] }, "a changed copy": { originalPredictionSnapshot: { ok: false } }, "36 hours and a minute old": { capturedAtMs: now - 36 * H - 6e4 }, "starts more than two hours later": { eventDateMs: now + 7.1 * H }, "other teams": { homeTeam: "Gamma" }, "the teams turned": { homeTeam: "Beta", awayTeam: "Alpha" }, "no sure game": { eventIdentityVerified: false }, "another league": { league: "wnba" }, "another rule": { rule: "x" } };
  rows = [row()]; const good = ask(g, true); ok("the good row is used, with its pick", good && good.picks.length === 1 && good.picks[0].pick === "OVER 150.5" && good.picks[0].line === 150.5);
  for (const k of Object.keys(bad)) { rows = [row(bad[k])]; ok("refused: " + k, ask(g, true) === null); } }
console.log("Auto Parley shadow-cache page tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
