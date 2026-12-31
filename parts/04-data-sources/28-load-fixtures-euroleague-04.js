/* PART of index.html. */
function bbFixtureFailMsg(e) {
const m = String(e && e.message || e || ""), s = Number(e && (e.status ?? e.statusCode)) || Number((/\b([45]\d\d)\b/.exec(m) || [])[1]) || 0;
return "Unable to load matches: " + (s === 401 || s === 403 ? "enter the PIN again, then tap the league again" : s === 429 ? "asked too often, wait a minute and tap the league again" : s >= 500 ? "the feed is down, tap the league again later" : /json|unexpected token|not valid|unexpected response/i.test(m) ? "bad answer from the feed, tap the league again" : "no connection, check it and tap the league again");
}
/* LOCKED INPUT loadFixturesEuroleague: owner order, do not change. */
async function loadFixturesEuroleague(league, offset, myToken, absoluteDateKey) {
const sel = document.getElementById("fixtureSelect");
const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
const meta = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league) : {
competition: "E",
source: "euroleague",
label: "EuroLeague"
};
try {
if (myToken !== _fixtureLoadToken) return;
const {primary: primary, previous: previous, competition: competition} = getEuroleagueSeasonCodes(league);
let games = [];
let _primaryErr = null;
try {
games = await fetchEuroleagueSeasonGames(primary, competition);
} catch (e1) {
_primaryErr = e1;
games = [];
}
if (myToken !== _fixtureLoadToken) return;
if (!games.length) {
try {
games = await fetchEuroleagueSeasonGames(previous, competition);
} catch (e2) {
if (_primaryErr) throw _primaryErr;
throw e2;
}
}
if (myToken !== _fixtureLoadToken) return;
const events = (games || []).filter(g => {
if (!g?.date || !bbIsFutureFixtureDate(g.date)) return false;
if (!euroleagueGameIsUpcoming(g) || euroleagueGameIsLive(g)) return false;
if (getLocalDateKeyFromISO(g.date) !== targetLocalKey) return false;
const sides = euroleagueGameSides(g);
return !!(sides.home && sides.away);
}).sort((a, b) => new Date(a.date) - new Date(b.date));
if (!events.length) {
sel.innerHTML = '<option value="">No upcoming matches</option>';
return;
}
sel.innerHTML = '<option value="">— Select match —</option>';
events.forEach(g => {
const homeSide = g.home || g.local || {};
const awaySide = g.away || g.road || {};
const homeClub = homeSide.club || homeSide.team || homeSide.participant || homeSide;
const awayClub = awaySide.club || awaySide.team || awaySide.participant || awaySide;
const homeName = homeClub.name || homeClub.fullName || homeClub.abbreviatedName || homeSide.name || homeSide.abbreviatedName || "Home";
const awayName = awayClub.name || awayClub.fullName || awayClub.abbreviatedName || awaySide.name || awaySide.abbreviatedName || "Away";
const homeId = String(homeClub.code || homeClub.teamCode || homeClub.id || homeSide.code || homeSide.teamCode || homeSide.id || resolveEuroleagueTeamCode(homeName, [], games) || "").toUpperCase();
const awayId = String(awayClub.code || awayClub.teamCode || awayClub.id || awaySide.code || awaySide.teamCode || awaySide.id || resolveEuroleagueTeamCode(awayName, [], games) || "").toUpperCase();
const tipoff = formatFixtureTime(g.date);
const opt = document.createElement("option");
opt.value = String(g.id || g.identifier || "");
opt.textContent = tipoff + " — " + homeName + " vs " + awayName;
opt.dataset.home = homeName;
opt.dataset.away = awayName;
opt.dataset.homeId = homeId;
opt.dataset.awayId = awayId;
opt.dataset.eventDate = g.date || "";
opt.dataset.eventTimestamp = "";
opt.dataset.source = meta.source || "euroleague";
opt.dataset.teamIdentitySource = "incrowd-euro-club-record";
opt.dataset.feedSeasonCode = String(g.__bbSeasonCode || g.seasonCode || "");
opt.dataset.feedProvider = String(g.__bbSourceProvider || "");
opt.dataset.feedCompetitionCode = String(g.__bbFeedCompetitionCode || "");
bbApplyFixtureVenueMeta(opt, g);
sel.appendChild(opt);
});
} catch (e) {
if (myToken !== _fixtureLoadToken) return;
logDebug("loadFixturesEuroleague failed", e);
sel.innerHTML = '<option value="">' + bbFixtureFailMsg(e) + "</option>";
}
}
/* END LOCKED INPUT */
