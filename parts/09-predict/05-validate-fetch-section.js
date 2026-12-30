/* PART of index.html. */
function validateFetchSection() {
const league = document.getElementById("leagueSelect")?.value || "";
const fetchBtn = document.getElementById("fetchBtn");
const _fetchRoute = !league || league === "unknown" ? "UNSUPPORTED" : typeof isAutoFetchLeague === "function" && isAutoFetchLeague(league) ? "AUTO-FETCH" : "MANUAL-ONLY";
const teamAName = document.getElementById("teamAName")?.value.trim() || "";
const teamBName = document.getElementById("teamBName")?.value.trim() || "";
const fixtureOpt = getSelectedFixtureOption();
if (fetchBtn) {
fetchBtn.dataset.fetchRoute = _fetchRoute;
fetchBtn.title = _fetchRoute === "AUTO-FETCH" ? "Automatic provider fetch is available." : _fetchRoute === "MANUAL-ONLY" ? "Manual-only league. Enter score history manually." : "No provider or manual league is selected.";
}
const hasActivity = !!teamAName || !!teamBName || !!fixtureOpt;
if (!league) {
if (fetchBtn) fetchBtn.disabled = true;
setFetchInputErrors([]);
return false;
}
const errors = [];
if (hasActivity) {
if (!teamAName) errors.push("Team A is empty.");
if (!teamBName) errors.push("Team B is empty.");
const sameById = AppState.selection.teamAId && AppState.selection.teamBId && String(AppState.selection.teamAId) === String(AppState.selection.teamBId);
const sameByName = teamAName && teamBName && normalizeTeamName(teamAName) === normalizeTeamName(teamBName);
if (sameById || sameByName) {
errors.push("Team A and Team B cannot be the same team.");
}
if (fixtureOpt) {
const homeId = String(fixtureOpt.dataset.homeId || "");
const awayId = String(fixtureOpt.dataset.awayId || "");
const fixtureHome = String(fixtureOpt.dataset.home || "");
const fixtureAway = String(fixtureOpt.dataset.away || "");
const sameHomeById = homeId && String(selectedTeamIds.A || "") && String(selectedTeamIds.A) === homeId;
const sameAwayById = awayId && String(selectedTeamIds.B || "") && String(selectedTeamIds.B) === awayId;
const sameHomeByName = !!teamAName && normalizeTeamName(teamAName) === normalizeTeamName(fixtureHome);
const sameAwayByName = !!teamBName && normalizeTeamName(teamBName) === normalizeTeamName(fixtureAway);
if (!(sameHomeById || sameHomeByName)) {
errors.push("Team A no longer matches the selected fixture.");
}
if (!(sameAwayById || sameAwayByName)) {
errors.push("Team B no longer matches the selected fixture.");
}
}
}
const isValid = errors.length === 0 && !!teamAName && !!teamBName;
if (fetchBtn) fetchBtn.disabled = !isValid || _fetchRoute !== "AUTO-FETCH";
setFetchInputErrors(hasActivity ? errors : []);
if (isValid && !g_engineAlertNeedsReview) {
acknowledgeGlobalEngineAlert();
}
return isValid;
}
