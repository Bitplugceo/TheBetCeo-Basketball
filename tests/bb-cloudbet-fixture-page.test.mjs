import fs from "node:fs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
function ok(name, condition) { if (condition) pass++; else { fail++; console.error("FAIL:", name); } }
ok("fixture scan supports 40 pages", /BB_SP_LOOKUP_PAGES\s*=\s*40/.test(html));
ok("partial Cloudbet pages retain usable fixtures", /if\s*\(_wPartial\)\s*partial\s*=\s*true;/.test(html));
ok("partial coverage is retained in the combined list", /partial:\s*partial/.test(html));
ok("Auto Parley scans the extended Cloudbet board", /Math\.min\(40,\s*Number\(maxPages\)/.test(html));
ok("incomplete fixture boards cannot filter games away", /!lst\.partial/.test(html));
ok("old boards are not reused to filter fresh provider options", /var board = b && b\.complete && b\.keys && b\.keys\.size \? b : null;/.test(html));
ok("Cloudbet fixtures are appended to selected leagues", html.includes("async function bbAppendCloudbetFixtures") && html.includes("await bbAppendCloudbetFixtures(league"));
ok("league matching uses the mapped league key", html.includes('String(leagueKey || "") === String(league)'));
ok("Auto Parley no longer awaits a 30-second booking-identity lookup", !/await withTimeout\(apResolveSportyBookAsync\(picks,\s*meta,\s*g\),\s*3e4\)/.test(html));
ok("optional SportyBet identity resolves asynchronously", html.includes("apBookTurn(function () { return apResolveSportyBookAsync(picks, meta, g); })"));
ok("booking uses the mapped SportyBet ID when available", html.includes("norm(entry.sbEventId || entry.eventId)"));
ok("a game is saved under the number its final score is found under", html.includes('opt.value = (espnLeague ? espnId : "") || num(sportyId) || String(e.eventId || cloudId);'));
ok("Cloudbet-only fixtures are not labeled as SportyBet IDs", html.includes("opt.dataset.sportyEventId = sportyId; opt.dataset.srMatchId = sportyId; opt.dataset.sbEventId = sportyId;"));
console.log("Cloudbet fixture page tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
