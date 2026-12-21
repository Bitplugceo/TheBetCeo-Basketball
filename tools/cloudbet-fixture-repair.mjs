import fs from "node:fs";
const file = "index.html";
let page = fs.readFileSync(file, "utf8");
const marker = "BB-CLOUDBET-FIRST-FIX-V1";
if (page.includes(marker)) { console.log("Cloudbet-first fixture repair already applied."); process.exit(0); }
function replaceExactly(oldText, newText, label) {
  const n = page.split(oldText).length - 1;
  if (n !== 1) throw new Error(label + ": expected one occurrence, found " + n);
  page = page.replace(oldText, newText);
}
const lines = (...x) => x.join("\n");
page = page.replaceAll("BB_SP_LIST_CACHE_V1", "BB_SP_LIST_CACHE_V2");
replaceExactly(
  'var BB_SP_LIST_TTL = 5 * 60 * 1e3, BB_SP_EVENT_TTL = 60 * 1e3, BB_SP_LOOKUP_PAGES = 8, BB_SP_LIST_MAX_VERIFY_AGE = 30 * 6e4;',
  'var BB_SP_LIST_TTL = 5 * 60 * 1e3, BB_SP_EVENT_TTL = 60 * 1e3, BB_SP_LOOKUP_PAGES = 40, BB_SP_LIST_MAX_VERIFY_AGE = 30 * 6e4;',
  "40-page scan"
);
replaceExactly(
  'maxPages = Math.max(1, Math.min(8, Number(maxPages || BB_SP_LOOKUP_PAGES) || 8));',
  'maxPages = Math.max(1, Math.min(40, Number(maxPages || BB_SP_LOOKUP_PAGES) || 40));',
  "page clamp"
);
replaceExactly(
  '(_bbSpListCache.complete || _bbSpListCache.capped || Number(_bbSpListCache.pages) >= maxPages)',
  '(_bbSpListCache.complete || Number(_bbSpListCache.pages) >= maxPages)',
  "old capped cache"
);
page = page.replace(
  '(_bbSpListPersisted.complete || _bbSpListPersisted.capped || _bbSpListPersisted.failedPages && _bbSpListPersisted.failedPages.length || Number(_bbSpListPersisted.pages) >= 8)',
  '(_bbSpListPersisted.complete || _bbSpListPersisted.partial || _bbSpListPersisted.failedPages && _bbSpListPersisted.failedPages.length || Number(_bbSpListPersisted.pages) >= 40)'
);
replaceExactly(
  'var startedAt = Date.now(), all = [], total = 0, got = 0, complete = false, failedPages = [], early = false, staleAny = false, staleMaxMs = 0;',
  'var startedAt = Date.now(), all = [], total = 0, got = 0, complete = false, partial = false, failedPages = [], early = false, staleAny = false, staleMaxMs = 0;',
  "partial coverage state"
);
replaceExactly(
  lines('if (_wPartial) {', 'failedPages.push(page);', 'break;', '}', 'if (!pageEvents.length && _wHasMore && !_wEnd) {', 'failedPages.push(page);', 'break;', '}', 'var reportedTotal = Number(js && js.data && js.data.totalNum);'),
  lines('if (_wPartial) partial = true;', 'if (!pageEvents.length && _wHasMore && !_wEnd) {', 'failedPages.push(page);', 'break;', '}', 'var reportedTotal = Number(js && (js.totalNum != null ? js.totalNum : js.data && js.data.totalNum));'),
  "retain usable events from partial Cloudbet aggregate"
);
replaceExactly(
  lines('if (!pageEvents.length) {', 'complete = true;', 'break;', '}'),
  lines('if (!pageEvents.length) {', 'complete = !partial;', 'break;', '}'),
  "empty final page partial status"
);
replaceExactly(
  lines('if (_wEnd) {', 'complete = true;', 'break;', '}', 'if (total > 0 && uniqueCount >= total) {', 'complete = true;', 'break;', '}'),
  lines('if (_wEnd) {', 'complete = !partial;', 'break;', '}', 'if (total > 0 && uniqueCount >= total) {', 'complete = !partial;', 'break;', '}'),
  "completion truth"
);
replaceExactly(
  lines('complete: complete,', 'totalPages: got,'),
  lines('complete: complete,', 'partial: partial,', 'totalPages: got,'),
  "store partial field"
);
replaceExactly(
  'var lst = await bbSportyGetList(base, Math.max(4, Math.min(8, Number(maxPages) || 8)), false);',
  'var lst = await bbSportyGetList(base, Math.max(4, Math.min(40, Number(maxPages) || 40)), false);',
  "Auto Parley board depth"
);
replaceExactly(
  'var _trusted = !!(lst && (lst.failedPages || []).length === 0 && keys.size && (lst.complete || lst.capped));',
  'var _trusted = !!(lst && !lst.partial && (lst.failedPages || []).length === 0 && keys.size && (lst.complete || lst.capped));',
  "trust only complete board"
);
replaceExactly(
  'var board = b && b.complete && b.keys && b.keys.size ? b : _apBoardCacheGood && _apBoardCacheGood.keys && _apBoardCacheGood.keys.size ? _apBoardCacheGood : null;',
  'var board = b && b.complete && b.keys && b.keys.size ? b : null;',
  "do not use stale previous board to filter"
);
replaceExactly(
  'var _sc = spCache(), _haveStale = !!(_sc && Array.isArray(_sc.events) && _sc.events.length && !(_sc.early && !_sc.complete) && Date.now() - Number(_sc.at || 0) < 15 * 60 * 1e3);',
  'var _haveStale = !!(_sc && Array.isArray(_sc.events) && _sc.events.length && !(_sc.early && !_sc.complete) && (_sc.complete || Date.now() - Number(_sc.at || 0) < 15 * 60 * 1e3));',
  "retry old incomplete list"
);
page = page
  .replaceAll("Loading SportyBet matches…", "Loading Cloudbet fixtures…")
  .replaceAll("Could not load SportyBet matches", "Could not load Cloudbet fixtures")
  .replaceAll("SportyBet board load failed", "Cloudbet fixture board load failed")
  .replaceAll("no trusted SportyBet board — listing filter skipped", "Cloudbet fixture coverage incomplete — listing filter skipped")
  .replaceAll("SportyBet board shows games but engine discovery found none", "Cloudbet fixture board shows games but engine discovery found none")
  .replaceAll("SportyBet line snapshot", "Cloudbet fixture list")
  .replaceAll("Some SportyBet pages failed to load", "Some Cloudbet fixture pages failed to load")
  .replaceAll("Showing saved SportyBet board", "Showing saved Cloudbet fixture list")
  .replaceAll("SportyBet has ", "Cloudbet has ");
replaceExactly(
  'try {\nawait withTimeout(apResolveSportyBookAsync(picks, meta, g), 3e4); /* BB-AP-BOOK-RESOLVE-V1 */\n} catch (_bkRes) {}\nvar res = bestOfGame(picks, meta);',
  'try {\nif (!g.__bbBookResolveStarted && typeof apResolveSportyBookAsync === "function") {\n  g.__bbBookResolveStarted = true;\n  Promise.resolve(apResolveSportyBookAsync(picks, meta, g)).then(function (n) {\n    g.__bbBookResolveStarted = false;\n    if (!(Number(n) > 0)) return;\n    var freshBook = bestOfGame(picks, meta);\n    if (freshBook && freshBook.best && S.games && S.games[g.key] === g) {\n      g.best = freshBook.best;\n      g.alts = freshBook.alts && freshBook.alts.length ? freshBook.alts : [freshBook.best];\n      try { save(); render(); } catch (_renderBook) {}\n    }\n  }).catch(function () { g.__bbBookResolveStarted = false; });\n}\n} catch (_bkRes) { g.__bbBookResolveStarted = false; }\nvar res = bestOfGame(picks, meta);',
  "nonblocking booking identity"
);
replaceExactly(
  'var evId = norm(entry.eventId);\nif (!evId) return 0;',
  'var evId = norm(entry.sbEventId || entry.eventId);\nif (!evId) return 0;',
  "use mapped SportyBet ID"
);
const helper = [
  "/* " + marker + ": Cloudbet fixtures for every selected competition; SportyBet is optional enrichment. */",
  "async function bbAppendCloudbetFixtures(league, targetLocalKey, myToken, sel) {",
  "  try {",
  "    const list = await bbSportyGetList(bbWorkerBase(), BB_SP_LOOKUP_PAGES, false);",
  "    if (myToken !== _fixtureLoadToken || !sel || !list || !Array.isArray(list.events)) return { added: 0, available: 0 };",
  "    const target = String(targetLocalKey || getLocalDateKey(0)), options = leagueOptions();",
  "    const matched = list.events.filter(function (e) {",
  "      if (!e) return false;",
  "      const ts = Number(e.estimateStartTime) || 0;",
  "      if (!(ts > Date.now()) || getLocalDateKeyFromISO(new Date(ts).toISOString()) !== target) return false;",
  "      const leagueKey = matchSportyTournamentToLeague({ name: String(e.__tn || e.tournamentName || e.competitionName || \"\"), category: { name: String(e.__tcat || e.categoryName || e.country || \"\") }, sport: { name: \"Basketball\" } }, options);",
  "      return String(leagueKey || \"\") === String(league);",
  "    });",
  "    let added = 0;",
  "    matched.forEach(function (e) {",
  "      const home = String(e.homeTeamName || \"\").trim(), away = String(e.awayTeamName || \"\").trim(), ts = Number(e.estimateStartTime) || 0;",
  "      if (!home || !away || !(ts > Date.now())) return;",
  "      let existing = null;",
  "      Array.prototype.some.call(sel.options, function (o) {",
  "        if (!o || !o.value) return false;",
  "        const oh = String(o.dataset.home || \"\").trim(), oa = String(o.dataset.away || \"\").trim(), ot = Date.parse(String(o.dataset.eventDate || \"\"));",
  "        if (!oh || !oa || !Number.isFinite(ot) || Math.abs(ot - ts) > (typeof BB_FIXTURE_MAX_KO_DIFF_MS === \"number\" ? BB_FIXTURE_MAX_KO_DIFF_MS : 2 * 36e5)) return false;",
  "        if (!(bbStrictTeamNameMatch(oh, home) && bbStrictTeamNameMatch(oa, away)) && !(bbStrictTeamNameMatch(oh, away) && bbStrictTeamNameMatch(oa, home))) return false;",
  "        existing = o; return true;",
  "      });",
  "      const cloudId = String(e.cloudbetEventId || e.eventId || \"\"), sportyId = String(e.sbEventId || \"\");",
  "      if (existing) {",
  "        if (cloudId) existing.dataset.cloudbetEventId = cloudId;",
  "        if (sportyId) existing.dataset.sbEventId = sportyId;",
  "        if (sportyId) existing.dataset.srMatchId = sportyId;",
  "        existing.dataset.fixtureProvider = String(e.provider || \"cloudbet\");",
  "        return;",
  "      }",
  "      if (!cloudId) return;",
  "      const opt = document.createElement(\"option\");",
  "      opt.value = String(e.eventId || cloudId);",
  "      opt.textContent = formatFixtureTime(new Date(ts).toISOString()) + \" — \" + home + \" vs \" + away;",
  "      opt.dataset.home = home; opt.dataset.away = away;",
  "      opt.dataset.eventDate = new Date(ts).toISOString();",
  "      opt.dataset.eventTimestamp = String(Math.floor(ts / 1000));",
  "      opt.dataset.source = \"cloudbet\";",
  "      opt.dataset.sourceProvider = String(e.provider || \"cloudbet\");",
  "      opt.dataset.fixtureProvider = String(e.provider || \"cloudbet\");",
  "      opt.dataset.cloudbetEventId = cloudId;",
  "      opt.dataset.sportyEventId = sportyId; opt.dataset.srMatchId = sportyId; opt.dataset.sbEventId = sportyId;",
  "      opt.dataset.tournamentName = String(e.__tn || \"\");",
  "      opt.dataset.tournamentId = String(e.__tid || \"\"); opt.dataset.competitionId = String(e.__tid || \"\");",
  "      opt.dataset.homeId = String(e.homeTeamId || e.homeId || \"\"); opt.dataset.awayId = String(e.awayTeamId || e.awayId || \"\");",
  "      sel.appendChild(opt); added++;",
  "    });",
  "    if (list.partial || (list.failedPages || []).length) {",
  "      try { engineDebug(\"Cloudbet fixture coverage is partial; retaining returned games\", { league: league, available: matched.length, added: added, failedPages: list.failedPages || [] }); } catch (_d) {}",
  "    }",
  "    return { added: added, available: matched.length, partial: !!list.partial };",
  "  } catch (e) {",
  "    try { engineDebug(\"Cloudbet fixture supplement failed\", { league: league, error: String(e && e.message || e).slice(0, 180) }); } catch (_d) {}",
  "    return { added: 0, available: 0, error: String(e && e.message || e) };",
  "  }",
  "}"
].join("\n");
const loaderAt = page.indexOf("async function loadFixtures(offsetOrDate = 0) {");
if (loaderAt < 0) throw new Error("loadFixtures() not found");
page = page.slice(0, loaderAt) + helper + "\n" + page.slice(loaderAt);
const oldElse = lines(
  "} else {",
  "if (myToken !== _fixtureLoadToken) return;",
  'toolbar.style.display = "flex";',
  'sel.style.display = "block";',
  'sel.innerHTML = \'<option value="">Automatic fixture provider is not configured for this league</option>\';',
  'setFetchAuditIssues([ "No ESPN, Sportradar, Incrowd or KBL automatic fixture route is configured for league key: " + String(league || "(empty)") + ". A provider mapping is required; no fixture source has been guessed." ]);',
  'setStatusHTML(\'<span style="color:#b42318;font-weight:700">Automatic fixture fetching is not configured for this competition. Enter teams manually or use a league with an active provider route.</span>\', "err");',
  "try {",
  'engineDebug("No automatic fixture route for selected league", {',
  "league: league",
  "});",
  "} catch (_routeNote) {}",
  "return;",
  "}",
  "if (myToken !== _fixtureLoadToken) return;",
  "/* Preserve the existing Worker stats-pack preload; it does not fetch SportyBet event details. */ try {"
);
const newElse = lines(
  "} else {",
  "if (myToken !== _fixtureLoadToken) return;",
  'toolbar.style.display = "flex";',
  'sel.style.display = "block";',
  'sel.innerHTML = \'<option value="">Loading Cloudbet fixtures…</option>\';',
  'try { engineDebug("No schedule provider mapping; using Cloudbet fixtures", { league: league }); } catch (_routeNote) {}',
  "}",
  "if (myToken !== _fixtureLoadToken) return;",
  "await bbAppendCloudbetFixtures(league, absoluteDateKey || getLocalDateKey(offset), myToken, sel);",
  "if (myToken !== _fixtureLoadToken) return;",
  "/* Preserve the existing Worker stats-pack preload; Cloudbet supplies fixtures while stats feeds remain separate. */ try {"
);
replaceExactly(oldElse,newElse,"Cloudbet fallback in selected-league loader");

fs.writeFileSync(file, page, "utf8");
console.log("Applied Cloudbet-first fixtures and non-blocking Auto Parley booking lookup.");
