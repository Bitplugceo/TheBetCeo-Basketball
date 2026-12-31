/* PART of index.html. */
}).sort((a, b) => new Date(a.date) - new Date(b.date));
if (myToken !== _fixtureLoadToken) return;
if (!events.length) {
if (_targetDayFailed) throw new Error("The target-day fixture feed failed to load; the day cannot be confirmed empty. Retry the fetch.");
sel.innerHTML = '<option value="">No upcoming matches</option>';
return;
}
sel.innerHTML = '<option value="">— Select match —</option>';
if (_targetDayFailed) {
const _noteOpt = document.createElement("option");
_noteOpt.disabled = true;
_noteOpt.textContent = "⚠ Target-day feed failed — list may be incomplete";
sel.appendChild(_noteOpt);
try {
if (typeof engineDebug === "function") engineDebug("Fixture list degraded: target-day feed failed; rendering surviving events only", {
league: league
});
} catch (_dgE) {}
}
events.forEach(ev => {
const comp = ev.competitions[0];
const competitors = comp.competitors || [];
const _saidHome = competitors.find(c => c && c.homeAway === "home"), _saidAway = competitors.find(c => c && c.homeAway === "away" && c !== _saidHome);
const home = _saidHome || competitors.find(c => c && c !== _saidAway);
const away = _saidAway || competitors.find(c => c && c !== home);
if (home && away && (home === away || home.team?.id && String(home.team.id) === String(away.team?.id))) return;
const homeName = home?.team?.displayName || "Home";
const awayName = away?.team?.displayName || "Away";
const homeId = home?.team?.id || "";
const awayId = away?.team?.id || "";
const tipoff = formatFixtureTime(ev.date);
const opt = document.createElement("option");
opt.value = String(ev.id || "");
opt.textContent = tipoff + " — " + homeName + " vs " + awayName;
opt.dataset.home = homeName;
opt.dataset.away = awayName;
opt.dataset.source = "espn";
opt.dataset.sourceProvider = "espn";
opt.dataset.homeId = homeId;
opt.dataset.awayId = awayId;
const _fxVenue = comp?.venue || null;
opt.dataset.venueId = String(_fxVenue?.id || "");
opt.dataset.venue = String(_fxVenue?.fullName || "");
opt.dataset.venueName = String(_fxVenue?.fullName || "");
opt.dataset.venueCity = String(_fxVenue?.address?.city || "");
opt.dataset.venueState = String(_fxVenue?.address?.state || "");
opt.dataset.venueCountry = String(_fxVenue?.address?.country || "");
opt.dataset.neutralSite = comp && typeof comp.neutralSite === "boolean" ? String(comp.neutralSite) : ""; /* not told = not known, never "at home" */
const _fixtureTs = extractSourceEventTimestamp(ev);
if (_fixtureTs.value) {
opt.dataset.eventDate = _fixtureTs.value;
opt.dataset.eventTimestamp = String(ev.startTimestamp ?? ev.timestamp ?? "");
} else {
opt.dataset.eventDate = "";
}
const _fixST = bbCoerceSeasonType(ev?.season?.type ?? ev?.seasonType?.type ?? comp?.season?.type ?? ev?.__bbLeagueSeasonType);
const _fixSeasonId = ev?.season?.id ?? ev?.season?.year ?? comp?.season?.id ?? comp?.season?.year ?? null;
const _fixTournamentId = ev?.tournament?.id ?? ev?.tournament?.slug ?? ev?.competition?.id ?? ev?.competition?.slug ?? null;
const _fixCompetitionId = typeof bbEspnCompetitionIdentity === "function" ? bbEspnCompetitionIdentity(ev, comp, league, {
season: _fixSeasonId,
stype: _fixST
}) : "";
opt.dataset.seasonType = _fixST != null ? String(_fixST) : "";
opt.dataset.seasonId = _fixSeasonId != null ? String(_fixSeasonId) : "";
opt.dataset.tournamentId = _fixTournamentId != null ? String(_fixTournamentId) : "";
opt.dataset.competitionId = _fixCompetitionId || "";
sel.appendChild(opt);
});
} catch (e) {
if (myToken !== _fixtureLoadToken) return;
logDebug("loadFixturesESPN failed", e);
sel.innerHTML = '<option value="">' + bbFixtureFailMsg(e) + "</option>";
}
}
/* END LOCKED INPUT */
const BB_LABEL_FORM_SEL = "input,select,textarea,button,option,canvas";
function bbLabelEligible(el) {
if (!el || el.nodeType !== 1 || el.matches(BB_LABEL_FORM_SEL + ",script,style")) return false;
if (el.closest("#results,#syndicateDashboard,#dropA,#dropB,select,.team-drop,.dropdown-list,#bbLeaguePickBtn")) return false;
return !el.querySelector(BB_LABEL_FORM_SEL);
}
