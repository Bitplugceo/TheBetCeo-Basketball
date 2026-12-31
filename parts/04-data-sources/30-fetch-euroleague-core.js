/* PART of index.html. */
/* LOCKED INPUT fetchEuroleagueCore: owner order, do not change. */
async function fetchEuroleagueCore(league, teamAName, teamBName) {
if (typeof window.__espnCoreFetchGen !== "number") window.__espnCoreFetchGen = 0;
const _fetchGen = ++window.__espnCoreFetchGen;
const _fetchLeague = String(league || "");
const _nameA = String(teamAName || "").trim();
const _nameB = String(teamBName || "").trim();
const _stillValid = function(idA, idB) {
if (window.__espnCoreFetchGen !== _fetchGen) return false;
if (window.__abortSignal && window.__abortSignal.aborted) return false;
const curLeague = document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value || _fetchLeague;
if (String(curLeague) !== _fetchLeague) return false;
const curA = String(document.getElementById("teamAName") && document.getElementById("teamAName").value || "").trim();
const curB = String(document.getElementById("teamBName") && document.getElementById("teamBName").value || "").trim();
if (curA && _nameA && curA !== _nameA) return false;
if (curB && _nameB && curB !== _nameB) return false;
if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA)) return false;
if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB)) return false;
return true;
};
try {
if (!_nameA || !_nameB) throw new Error("Enter both team names before fetching.");
const _euroMeta = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league) : {
competition: "E",
label: "EuroLeague",
source: "euroleague"
};
const _euroLabel = _euroMeta.label || "EuroLeague";
const _otherP = bbOtherCompetitionGames(getSelectedFixtureOption(), league);
setStatusHTML('<span class="spinner"></span>Loading ' + _euroLabel + " season feeds...", "loading");
const {primary: primary, competition: competition} = getEuroleagueSeasonCodes(league);
const [allGames, clubs] = await Promise.all([ loadEuroleagueGamesForStats(league), fetchEuroleagueClubs(primary, competition) ]);
const _seasonReport = allGames && allGames.__report || {
loaded: {},
failed: {}
};
const _failedSeasons = Object.keys(_seasonReport.failed || {});
const _seasonWarn = _failedSeasons.length ? "⚠️ " + _euroLabel + " season feed(s) failed to load: " + _failedSeasons.join(", ") + " — stats/H2H may be incomplete. Tap Fetch Stats again." : "";
if (!allGames.length) {
throw new Error("Could not load any " + _euroLabel + " games (" + (_failedSeasons.length ? _failedSeasons.map(k => k + ": " + _seasonReport.failed[k]).join("; ") : "feeds returned no games") + "). Check connection and tap Fetch Stats again.");
}
const _sfOpt = getSelectedFixtureOption();
const _sfHomeName = _sfOpt ? _euroNormName(_sfOpt.dataset.home) : "";
const _sfAwayName = _sfOpt ? _euroNormName(_sfOpt.dataset.away) : "";
const _sfHomeCode = _sfOpt ? String(_sfOpt.dataset.homeId || "").toUpperCase() : "";
const _sfAwayCode = _sfOpt ? String(_sfOpt.dataset.awayId || "").toUpperCase() : "";
const _knownCodes = new Set(Array.from(_euroCollectClubEntries(clubs, allGames).keys()));
const _codeKnown = c => !!c && _knownCodes.has(String(c).toUpperCase());
const _pickCode = (name, selected, fxName, fxCode) => {
const nn = _euroNormName(name);
if (fxCode && nn && fxName && nn === fxName && _codeKnown(fxCode)) return fxCode;
if (selected && _codeKnown(selected) && euroleagueCodeMatchesName(selected, name, clubs, allGames)) return String(selected).toUpperCase();
const r = resolveEuroleagueTeamCode(name, clubs, allGames);
if (r) return r;
if (fxCode && nn && fxName && nn === fxName) return fxCode;
return null;
};
let teamAId = _pickCode(_nameA, selectedTeamIds.A, _sfHomeName, _sfHomeCode);
let teamBId = _pickCode(_nameB, selectedTeamIds.B, _sfAwayName, _sfAwayCode);
teamAId = teamAId ? String(teamAId).toUpperCase() : null;
teamBId = teamBId ? String(teamBId).toUpperCase() : null;
if (!teamAId) throw new Error("Can't find \"" + _nameA + '" in ' + _euroLabel + " clubs/games.");
if (!teamBId) throw new Error("Can't find \"" + _nameB + '" in ' + _euroLabel + " clubs/games.");
if (String(teamAId) === String(teamBId)) throw new Error("Team A and Team B cannot be the same team.");
if (!_stillValid()) return;
selectedTeamIds.A = String(teamAId);
selectedTeamIds.B = String(teamBId);
const _playedCount = code => allGames.filter(g => {
if (!euroleagueGameIsPlayed(g)) return false;
const sides = euroleagueGameSides(g);
return bbEuroGameSideCode(sides.home) === code || bbEuroGameSideCode(sides.away) === code;
}).length;
const _noDataMsg = (name, code) => safeText(name) + " (" + safeText(code) + "): only " + _playedCount(code) + " played game(s) found ❌";
setStatusHTML('<span class="spinner"></span>Building recent games for Last-5 form from Incrowd feeds...', "loading");
const selectedFixture = getSelectedFixtureOption();
bbEuroGiveFeedIdentity(selectedFixture, league, teamAId, teamBId, allGames);
const _asOfFixture = selectedFixture?.dataset?.eventDate || "";
const _fixtureGameId = String(selectedFixture?.dataset?.sourceEventId || (selectedFixture?.dataset?.source === "incrowd" || selectedFixture?.dataset?.source === "euroleague" || selectedFixture?.dataset?.source === "eurocup" ? selectedFixture?.value || "" : ""));
const _ledgerCompetitionId = "euroleague:" + String(competition).toUpperCase();
let _bgRefreshTimer = null;
const _bgRefreshInputs = function() {
if (_bgRefreshTimer) clearTimeout(_bgRefreshTimer);
_bgRefreshTimer = setTimeout(function() {
_bgRefreshTimer = null;
try {
if (!_stillValid(teamAId, teamBId)) return;
if (window.__bbQxManual && (window.__bbQxManual.A === true || window.__bbQxManual.B === true)) return;
const root = typeof AppState !== "undefined" && AppState.context ? AppState.context.data : null;
if (!root || !root.A || !root.B) return;
const _a2 = buildEuroleagueTeamStats(teamAId, allGames, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
const _b2 = buildEuroleagueTeamStats(teamBId, allGames, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
if (!_a2 && !_b2) return;
const _bind = function(side, stats) {
/* a side without games any more keeps no old numbers */
if (!stats) {
root[side].overall = null;
root[side].lastGameDate = "";
return;
}
root[side].overall = {
