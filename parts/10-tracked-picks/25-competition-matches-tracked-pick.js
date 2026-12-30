/* PART of index.html. */
function bbTrackedCompetitionIds(value) {
const out = { competition: "", tournament: "" }, first = l => { const v = l.find(x => x != null && typeof x !== "object" && String(x).trim()); return v == null ? "" : String(v).trim(); };
const v = value && typeof value === "object" ? value : {}, inner = o => o && Array.isArray(o.competitions) ? o.competitions[0] : null;
[ v, v.fixtureMeta, v.snapshot && v.snapshot.fixtureMeta, v.meta, v.event, inner(v.header), inner(v.event) ].forEach(o => {
if (!o || typeof o !== "object") return;
const c = o.competition || {}, t = o.tournament || {};
out.competition = out.competition || first([ o.competitionId, o.competitionID, o.competition_id, c.id, c.competitionId ]);
out.tournament = out.tournament || first([ o.tournamentId, o.uniqueTournamentId, o.uniqueTournament && o.uniqueTournament.id, t.uniqueTournament && t.uniqueTournament.id, t.id, c.uniqueTournament && c.uniqueTournament.id ]);
});
return out;
}
function bbTrackedCompetitionIdentity(value) {
if (!value || typeof value !== "object") return "";
const fixture = value.fixtureMeta && typeof value.fixtureMeta === "object" ? value.fixtureMeta : {};
const snapFixture = value.snapshot && value.snapshot.fixtureMeta && typeof value.snapshot.fixtureMeta === "object" ? value.snapshot.fixtureMeta : {};
const headerComp = value.header && Array.isArray(value.header.competitions) ? value.header.competitions[0] : null;
const eventComp = value.event && Array.isArray(value.event.competitions) ? value.event.competitions[0] : null;
const candidates = [ value.competitionId, value.competitionID, value.competition_id, value.tournamentId, value.uniqueTournamentId, value.tournament && (value.tournament.uniqueTournament && value.tournament.uniqueTournament.id || value.tournament.id), value.uniqueTournament && value.uniqueTournament.id, value.competition && (value.competition.uniqueTournament && value.competition.uniqueTournament.id || value.competition.id || value.competition.competitionId), fixture.competitionId, fixture.competitionID, fixture.competition_id, fixture.tournamentId, fixture.uniqueTournamentId, fixture.tournament && (fixture.tournament.uniqueTournament && fixture.tournament.uniqueTournament.id || fixture.tournament.id), fixture.uniqueTournament && fixture.uniqueTournament.id, snapFixture.competitionId, snapFixture.competitionID, snapFixture.competition_id, snapFixture.tournamentId, snapFixture.uniqueTournamentId, snapFixture.tournament && (snapFixture.tournament.uniqueTournament && snapFixture.tournament.uniqueTournament.id || snapFixture.tournament.id), snapFixture.uniqueTournament && snapFixture.uniqueTournament.id, value.meta && (value.meta.competitionId || value.meta.tournamentId || value.meta.competition && value.meta.competition.id), value.event && (value.event.competitionId || value.event.tournamentId || value.event.competition && value.event.competition.id), headerComp && (headerComp.competitionId || headerComp.competitionID || headerComp.tournamentId || headerComp.uniqueTournamentId), eventComp && (eventComp.competitionId || eventComp.competitionID || eventComp.tournamentId || eventComp.uniqueTournamentId) ];
for (const candidate of candidates) {
if (candidate == null || typeof candidate === "object") continue;
const id = String(candidate).trim();
if (id && !/^(null|undefined|nan)$/i.test(id)) return id;
}
return "";
}
function bbCompetitionMatchesTrackedPick(pick, competition) {
if (!pick || !competition) return false;
const normLeague = v => typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(v || "") : String(v || "").toLowerCase().trim();
const compLeague = normLeague(competition.league || competition.leagueKey || competition._league || "");
const pickLeague = normLeague(pick.league || "");
if (compLeague && pickLeague && compLeague !== pickLeague) return false;
const wantIds = bbTrackedCompetitionIds(pick), gotIds = bbTrackedCompetitionIds(competition);
const expectedCompetition = wantIds.competition, returnedCompetition = gotIds.competition;
if (expectedCompetition && returnedCompetition && !/^basketball-[a-z]/i.test(expectedCompetition) && expectedCompetition !== returnedCompetition) return false;
if (wantIds.tournament && gotIds.tournament && wantIds.tournament !== gotIds.tournament) return false;
/* one source writes both kinds in one form ("espn:nba:competition:…"): those can be compared */
const oneForm = (x, y) => !!x && !!y && x.includes(":") && x.split(":").slice(0, 3).join(":") === y.split(":").slice(0, 3).join(":");
if (!returnedCompetition && oneForm(expectedCompetition, gotIds.tournament) && expectedCompetition !== gotIds.tournament || !expectedCompetition && oneForm(wantIds.tournament, returnedCompetition) && wantIds.tournament !== returnedCompetition) return false;
const comps = Array.isArray(competition.competitors) ? competition.competitors : [];
if (comps.length < 2) return false;
const [ home, away ] = bbTwoSides(comps);
if (!home || !away || home === away) return false;
const idOf = c => String(c?.id ?? c?.team?.id ?? c?.teamId ?? c?.competitor?.id ?? "").trim();
const hId = idOf(home), aId = idOf(away);
const pickAId = String(pick.homeId || pick.teamAId || pick.homeTeamId || "").trim();
const pickBId = String(pick.awayId || pick.teamBId || pick.awayTeamId || "").trim();
if (pickAId && pickBId && hId && aId) {
const direct = pickAId === hId && pickBId === aId;
const reverse = pickAId === aId && pickBId === hId;
if (direct || reverse) return true;
}
const teamName = c => [ c?.team?.displayName, c?.team?.shortDisplayName, c?.team?.name, c?.team?.nickname, c?.displayName, c?.shortDisplayName, c?.name, c?.nickname, c?.abbreviation ].filter(Boolean);
const pickANames = [ pick.homeTeam, pick.teamAName, pick.teamA ].filter(Boolean);
const pickBNames = [ pick.awayTeam, pick.teamBName, pick.teamB ].filter(Boolean);
if (!pickANames.length || !pickBNames.length || typeof bbStrictTeamNameMatch !== "function") return false;
const nameMatches = (names, comp) => names.some(n => teamName(comp).some(v => bbStrictTeamNameMatch(n, v)));
const aHome = nameMatches(pickANames, home), aAway = nameMatches(pickANames, away);
const bHome = nameMatches(pickBNames, home), bAway = nameMatches(pickBNames, away);
if (aHome && bAway && !aAway && !bHome || aAway && bHome && !aHome && !bAway) return true;
/* Design: the score was asked for by this pick's own game number, so one team that is surely the same is enough when the start fits too */
const _pickAt = safeParseDate(pick.eventDate) || Number(pick.startTime) || 0;
if (window.BBTeams && window.BBTeams.sides(pickANames, pickBNames, _pickAt, teamName(home), teamName(away), Date.parse(String(competition.date || "")) || _pickAt)) return true;
if (typeof bbLooseTeamNameMatch === "function") {
const looseMatches = (names, comp) => names.some(n => teamName(comp).some(v => bbStrictTeamNameMatch(n, v) || bbLooseTeamNameMatch(n, v)));
const laHome = looseMatches(pickANames, home), laAway = looseMatches(pickANames, away);
const lbHome = looseMatches(pickBNames, home), lbAway = looseMatches(pickBNames, away);
return laHome && lbAway && !laAway && !lbHome || laAway && lbHome && !laHome && !lbAway;
}
return false;
}
