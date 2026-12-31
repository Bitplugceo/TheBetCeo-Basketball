/* PART of index.html. */
/* LOCKED INPUT loadFixtures: owner order, do not change. */
async function loadFixtures(offsetOrDate = 0) {
const myToken = ++_fixtureLoadToken;
const league = document.getElementById("leagueSelect")?.value || "";
const toolbar = document.getElementById("fixtureToolbar");
if (typeof bbIsRetiredNoHistoryLeague === "function" && bbIsRetiredNoHistoryLeague(league)) {
  setStatusHTML("This competition has been permanently removed because no historical-results provider is configured.", "err");
  return;
}
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(league)) {
engineDebug("women's competition blocked at fetch time", {
leagueKey: league
});
return;
}
const sel = document.getElementById("fixtureSelect");
if (!toolbar || !sel) return;
const isAbs = typeof offsetOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(offsetOrDate);
const offset = isAbs ? 0 : Number(offsetOrDate) || 0;
const absoluteDateKey = isAbs ? dateStringToLocalKey(offsetOrDate) : "";
toolbar.style.display = "flex";
sel.style.display = "block";
setFixtureDay(isAbs ? offsetOrDate : offset);
sel.innerHTML = '<option value="">Loading matches...</option>';
sel.value = "";
bbWipeMatchState("fixture list reload (Today / Tomorrow / new list)");
validateFetchSection();
/* Design: the fixture list of the bookmakers is asked for now, beside the schedule feed; the step after the feed only reads it. */
try { bbSportyGetList(bbWorkerBase(), BB_SP_LOOKUP_PAGES, false).catch(function() {}); } catch (_listAhead) {}
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) {
await loadFixturesEuroleague(league, offset, myToken, absoluteDateKey);
} else if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) {
await loadFixturesKbl(league, offset, myToken, absoluteDateKey);
} else if (isEspnAutoFetchLeague(league)) {
await loadFixturesESPN(league, offset, myToken, absoluteDateKey);
} else if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) {
await loadFixturesSportradar(league, offset, myToken, absoluteDateKey);
} else {
if (myToken !== _fixtureLoadToken) return;
toolbar.style.display = "flex";
sel.style.display = "block";
sel.innerHTML = '<option value="">Loading games…</option>';
try { engineDebug("No schedule provider mapping; using the games of the bookmakers", { league: league }); } catch (_routeNote) {}
}
if (myToken !== _fixtureLoadToken) return;
await bbAppendBookFixtures(league, absoluteDateKey || getLocalDateKey(offset), myToken, sel);
if (myToken !== _fixtureLoadToken) return;
if (sel.options.length === 1 && /^Loading/.test(sel.options[0].textContent)) sel.options[0].textContent = "No upcoming matches";
try {
bbPreloadSlate(league, sel);
} catch (_bpl) {}
}
/* END LOCKED INPUT */
