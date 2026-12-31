/* PART of index.html. */
function closeDrop(dropId) {
const drop = document.getElementById(dropId);
if (drop) {
drop.style.display = "none";
drop.innerHTML = "";
}
if (activeDropTeam === (dropId === "dropA" ? "A" : "B")) activeDropTeam = null;
}
function selectTeam(side, name, id) {
const inputId = side === "A" ? "teamAName" : "teamBName";
const dropId = side === "A" ? "dropA" : "dropB";
document.getElementById(inputId).value = name;
selectedTeamIds[side] = id || null;
closeDrop(dropId);
activeDropTeam = null;
validateFetchSection();
}
function lookupTeamId(name, leagueHint) {
const n = normalizeTeamName(name);
const map = leagueHint === "nba" ? NBA_TEAM_MAP : leagueHint === "wnba" || leagueHint === "wnba_pre" ? WNBA_TEAM_MAP : normalizeLeagueKey(leagueHint) === "ncaa" ? NCAA_TEAM_MAP : null;
return map && Object.prototype.hasOwnProperty.call(map, n) ? map[n] : null;
}
async function onTeamInput(side) {
const inputId = side === "A" ? "teamAName" : "teamBName";
const dropId = side === "A" ? "dropA" : "dropB";
const input = document.getElementById(inputId);
const drop = document.getElementById(dropId);
const val = input.value.trim();
const league = document.getElementById("leagueSelect").value;
const normVal = normalizeTeamName(val);
if (normVal !== g_lastFetchedTeams[side]) {
if (g_lastFetchedTeams[side]) {
clearAutoFill(side);
} else {
setStatusText("", "");
setFetchAuditIssues([]);
resetResultsTable();
}
}
selectedTeamIds[side] = null;
validateFetchSection();
/* a search that still runs is stopped at every change of the box, also when the box is emptied */
if (g_teamSearchControllers[side]) g_teamSearchControllers[side].abort();
if (!val) {
closeDrop(dropId);
return;
}
if (!(typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(league) : isEspnAutoFetchLeague(league))) {
closeDrop(dropId);
return;
}
g_teamSearchControllers[side] = new AbortController;
const currentSignal = g_teamSearchControllers[side].signal;
try {
const teams = await fetchLeagueTeamCatalog(league);
if (currentSignal.aborted) return;
if (!input || !input.isConnected || input.value.trim() !== val) {
closeDrop(dropId);
return;
}
const matches = teams.filter(t => normalizeTeamName(t.name).includes(normVal)).slice(0, 20);
if (!matches.length) {
closeDrop(dropId);
return;
}
drop.innerHTML = "";
const group = document.createElement("div");
group.className = "group-label";
group.textContent = league.toUpperCase();
drop.appendChild(group);
matches.forEach(team => {
const div = document.createElement("div");
div.dataset.id = team.id;
div.dataset.name = team.name;
div.innerHTML = highlight(team.name, val);
div.addEventListener("mousedown", () => selectTeam(side, team.name, team.id));
drop.appendChild(div);
});
drop.style.display = "block";
activeDropTeam = side;
validateFetchSection();
} catch (err) {
if (!currentSignal.aborted) {
closeDrop(dropId); /* the names of the search before do not stay open */
console.error("[BB Engine] Autocomplete fetch failed", err);
}
}
}
document.addEventListener("click", e => {
if (!e.target.closest(".autocomplete-wrap")) {
closeDrop("dropA");
closeDrop("dropB");
}
});
