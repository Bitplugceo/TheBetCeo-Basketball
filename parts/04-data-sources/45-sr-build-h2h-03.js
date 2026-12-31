/* PART of index.html. */
/* LOCKED INPUT loadFixturesSportradar: owner order, do not change. */
async function loadFixturesSportradar(league, offset, myToken, absoluteDateKey) {
const sel = document.getElementById("fixtureSelect");
const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
try {
const games = await srSeasonMatches(league, "", {
minValidRows: 1,
maxSeasons: 2
});
if (myToken !== _fixtureLoadToken) return;
const _srInc = !!games.bbIncomplete;
const events = games.filter(g => !g.isEnded && !g.isStarted && g.date && bbIsFutureFixtureDate(g.date) && getLocalDateKeyFromISO(g.date) === targetLocalKey).sort((a, b) => new Date(a.date) - new Date(b.date));
if (!events.length) {
const next = games.filter(g => !g.isEnded && g.date && Date.parse(g.date) > Date.now()).sort((a, b) => new Date(a.date) - new Date(b.date))[0];
if (_srInc && !games.length) {
sel.innerHTML = '<option value="">Unable to load matches — some season feeds failed; retry</option>';
return;
}
sel.innerHTML = '<option value="">' + (_srInc ? "No upcoming matches; the list may be incomplete (feed failures) " : "No upcoming matches") + (next ? "(next: " + new Date(next.date).toLocaleDateString() + ")" : "") + "</option>";
return;
}
if (_srInc) {
try {
logDebug("loadFixturesSportradar partial season load", {
failedSeasons: (games.bbFailedSeasons || []).join(",")
});
} catch (_lg) {}
}
sel.innerHTML = '<option value="">— Select match —</option>';
events.forEach(g => {
const opt = document.createElement("option");
opt.value = g.id;
opt.textContent = formatFixtureTime(g.date) + " — " + g.home.name + " vs " + g.away.name;
opt.dataset.home = g.home.name;
opt.dataset.away = g.away.name;
opt.dataset.homeId = g.home.code;
opt.dataset.awayId = g.away.code;
opt.dataset.eventDate = g.date;
opt.dataset.eventTimestamp = String(Math.round(Date.parse(g.date) / 1e3));
opt.dataset.srMatchId = g.srMatchId;
opt.dataset.source = "sportradar";
opt.dataset.sourceProvider = "sportradar";
opt.dataset.competitionId = g.utid != null ? "sportradar:ut:" + String(g.utid) : "";
opt.dataset.seasonId = g.seasonId != null ? String(g.seasonId) : "";
bbApplyFixtureVenueMeta(opt, g);
sel.appendChild(opt);
});
srPrefetchFormForEvents(events, league);
} catch (e) {
if (myToken !== _fixtureLoadToken) return;
logDebug("loadFixturesSportradar failed", e);
sel.innerHTML = '<option value="">' + bbFixtureFailMsg(e) + "</option>";
}
}
/* END LOCKED INPUT */
