/* PART of index.html. */
function getSelectedFixtureOption() {
const select = document.getElementById("fixtureSelect");
if (!select || select.selectedIndex < 0) return null;
const opt = select.options[select.selectedIndex];
return opt && opt.value ? opt : null;
}
function buildFetchAuditIssues({league: league, teamAName: teamAName, teamBName: teamBName, aStats: aStats, bStats: bStats, h2hGames: h2hGames}) {
const issues = [];
const fixtureOpt = getSelectedFixtureOption();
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
issues.push("Team A no longer matches the selected fixture.");
}
if (!(sameAwayById || sameAwayByName)) {
issues.push("Team B no longer matches the selected fixture.");
}
}
const requirePairSample = (scoredCount, allowedCount, need, label) => {
const scored = Number(scoredCount || 0);
const allowed = Number(allowedCount || 0);
const minCount = Math.min(scored, allowed);
if (!minCount) {
issues.push(`${label} is missing.`);
return;
}
if (minCount < need) {
issues.push(`${label} has only ${minCount} game${minCount === 1 ? "" : "s"} — full model needs ${need}.`);
}
};
requirePairSample(aStats?.scored?.length, aStats?.allowed?.length, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10), `${teamAName || "Team A"} overall FT sample`);
requirePairSample(bStats?.scored?.length, bStats?.allowed?.length, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10), `${teamBName || "Team B"} overall FT sample`);
const normalizedLeague = normalizeLeagueKey(league);
if (normalizedLeague === "nba" || normalizedLeague === "ncaa") {
requirePairSample(aStats?.h1Scored?.length, aStats?.h1Allowed?.length, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10), `${teamAName || "Team A"} overall 1H sample`);
requirePairSample(bStats?.h1Scored?.length, bStats?.h1Allowed?.length, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10), `${teamBName || "Team B"} overall 1H sample`);
}
[ [ aStats, teamAName, "Team A" ], [ bStats, teamBName, "Team B" ] ].forEach(([st, nm, fb]) => {
const u = Number(st && st.regUnverified || 0);
if (u > 0) issues.push((nm || fb) + ": " + u + " game(s) were excluded because regulation scoring could not be verified; no final OT score is used.");
});
return issues;
}
