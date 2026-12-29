import fs from "node:fs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
function ok(name, condition) {
  if (condition) pass++;
  else { fail++; console.error("FAIL:", name); }
}
function blockAfter(needle, endNeedle) {
  const start = html.indexOf(needle);
  if (start < 0) return "";
  const end = endNeedle ? html.indexOf(endNeedle, start) : -1;
  return html.slice(start, end < 0 ? Math.min(html.length, start + 6000) : end);
}
const picker = blockAfter("function leagueOptions()", "var BB_SPORTY_LEAGUE_ALIASES");
const dayScript = blockAfter("(function bbDayLeaguesInstall()", "(function bbViewportFill()");
const queueEnsure = blockAfter("async function bbArchiveEnsureQueueReady()", "function bbArchiveLoadQueue");
const queueSave = blockAfter("async function bbArchiveSaveQueue", "function bbArchiveQueueHas");
const cloudMapper = blockAfter("function bbMatchCloudbetTournamentToLeague", "function bbAllLeaguesForDay");
const archPull = blockAfter("async function bbArchivePull", "async function bbArchiveWriteRecord");
const selectStart = html.indexOf('<select id="leagueSelect"');
const selectEnd = html.indexOf("</select>", selectStart);
const mainSelect = selectStart >= 0 && selectEnd > selectStart ? html.slice(selectStart, selectEnd) : "";
ok("main page keeps the full 250+ option league registry", (mainSelect.match(/<option\b/g) || []).length > 250);
ok("main selector still contains NBA, NCAA, NCAA Women and WNBA", ['value="nba"', 'value="ncaa"', 'value="ncaaw"', 'value="wnba"'].every(x => mainSelect.includes(x)));
ok("main page day helper restores every league and never filters by current day (words of the code only)", dayScript.includes("showAll(s)") && !/o\.hidden\s*=\s*!keep|bbAllLeaguesForDay/.test(dayScript));
ok("Auto Parley retains the explicit excluded-women filter (words of the code only)", picker.includes("bbIsExcludedWomenLeague"));
ok("Auto Parley no longer excludes competitions for lacking a separate history provider (words of the code only)", !picker.includes("isAutoFetchLeague(o.value)"));
ok("Cloudbet competition-key suffix matching is enabled (words of the code only)", cloudMapper.includes("slug.endsWith(o.key)") && html.includes("bbMatchCloudbetTournamentToLeague(g, opts)"));
ok("selected-league Cloudbet fixture supplement uses Cloudbet competition IDs (words of the code only)", html.includes("leagueFor({ id: e.__tid") && html.includes("leagueForTournament: function(t)"));
ok("Auto Parley reports unmapped Cloudbet competition names (words of the code only)", html.includes("Cloudbet competitions are not mapped to the engine league registry"));
ok("date toolbar creates a higher stacking context than status row", /#apToolbar\{position:relative;z-index:50;overflow:visible\}/.test(html) && /#apStatusRow\{[^}]*z-index:1/.test(html));
ok("date menu is above the toolbar/status stacking order", /#apDayMenu\{[^}]*z-index:2147483000/.test(html));
ok("pending-snapshot queue migration reads legacy queue before removing it (words of the code only)", queueEnsure.includes("localStorage.getItem(BB_ARCHIVE_QUEUE_KEY)") && queueEnsure.includes("_bbIdbTx(\"readwrite\"") && queueEnsure.includes("localStorage.removeItem(BB_ARCHIVE_QUEUE_KEY)"));
ok("pending-snapshot queue primary storage is IndexedDB (words of the code only)", queueSave.includes("_bbIdbTx(\"readwrite\"") && !queueSave.includes("localStorage.setItem"));
ok("pending-snapshot queue no longer writes localStorage (words of the code only)", !/localStorage\.setItem\(BB_ARCHIVE_QUEUE_KEY/.test(html));
ok("queue flush waits for IndexedDB hydration (words of the code only)", /async function bbArchiveFlushSamples\(\)\s*\{\s*if \(g_bbArchiveFlushInFlight\).*?await bbArchiveEnsureQueueReady\(\)/s.test(html));
ok("archive read-back retries transient network and R2 failures (words of the code only)", archPull.includes("attempt < 4") && archPull.includes("res.status >= 500") && archPull.includes("setTimeout"));
console.log("Auto Parley/full-registry/archive page tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
