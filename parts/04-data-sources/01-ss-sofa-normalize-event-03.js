/* PART of index.html. */
function ssSofaNormalizeEvent(input) {
const raw = ssSofaEventBody(input);
if (!raw || typeof raw !== "object") return {};
const asObj = (v, k) => v && typeof v === "object" ? v : { [k]: String(v || "") };
const tournamentRaw = asObj(raw.tournament || raw.tournamentData || raw.tournament_data || {}, "name");
const uniqueRaw = tournamentRaw.uniqueTournament || tournamentRaw.unique_tournament || tournamentRaw.uniqueTournamentData || tournamentRaw.unique_tournament_data || raw.uniqueTournament || raw.unique_tournament || {};
const uniqueId = uniqueRaw.id ?? uniqueRaw.uniqueTournamentId ?? uniqueRaw.unique_tournament_id ?? tournamentRaw.uniqueTournamentId ?? tournamentRaw.unique_tournament_id ?? raw.unique_tournament_id ?? null;
const tournamentId = tournamentRaw.id ?? tournamentRaw.tournamentId ?? tournamentRaw.tournament_id ?? raw.tournament_id ?? null;
const uniqueName = uniqueRaw.name ?? uniqueRaw.uniqueTournamentName ?? uniqueRaw.unique_tournament_name ?? tournamentRaw.uniqueTournamentName ?? tournamentRaw.unique_tournament_name ?? "";
const tournamentName = tournamentRaw.name ?? tournamentRaw.tournamentName ?? tournamentRaw.tournament_name ?? "";
const uniqueSlug = uniqueRaw.slug ?? uniqueRaw.unique_tournament_slug ?? "";
const tournamentSlug = tournamentRaw.slug ?? tournamentRaw.tournament_slug ?? "";
const uniqueTournament = uniqueId != null ? Object.assign({}, uniqueRaw, {
id: uniqueId,
name: uniqueName || tournamentName,
slug: uniqueSlug
}) : Object.keys(uniqueRaw).length ? uniqueRaw : undefined;
const categoryRaw = tournamentRaw.category ?? raw.category ?? null;
const category = typeof categoryRaw === "string" ? {
name: categoryRaw
} : categoryRaw;
const sportRaw = raw.sport || raw.sports || category && category.sport || null;
const statusIn = raw.status || raw.eventStatus || raw.event_status || {};
const statusRaw = asObj(typeof statusIn === "string" && /^(ended|final|finished|complete|completed)$/i.test(statusIn.trim()) ? "finished" : statusIn, "type");
let statusType = statusRaw.type ?? statusRaw.status ?? raw.status_type ?? raw.statusType ?? "";
if (!statusType && (Number(statusRaw.code ?? raw.status_code) === 100 || /^(ended|final|finished|complete|completed)$/i.test(String(statusRaw.description || statusRaw.name || "")))) statusType = "finished";
const homeRaw = raw.homeTeam || raw.home_team || raw.home || raw.team_home || null;
const awayRaw = raw.awayTeam || raw.away_team || raw.away || raw.team_away || null;
const homeScoreRaw = raw.homeScore ?? raw.home_score ?? raw.homeResult ?? raw.home_result ?? null;
const awayScoreRaw = raw.awayScore ?? raw.away_score ?? raw.awayResult ?? raw.away_result ?? null;
let startTimestamp = raw.startTimestamp ?? raw.start_timestamp ?? raw.timestamp ?? raw.eventTimestamp ?? raw.event_timestamp ?? null;
if (startTimestamp == null) {
const timeText = raw.startTime ?? raw.start_time ?? raw.date ?? raw.startDate ?? raw.start_date ?? "";
const ms = Date.parse(String(timeText));
if (Number.isFinite(ms)) startTimestamp = Math.floor(ms / 1e3);
}
const normalized = Object.assign({}, raw, {
id: raw.id ?? raw.eventId ?? raw.event_id ?? raw.gameId ?? raw.game_id ?? null,
startTimestamp: Number(startTimestamp) > 1e11 ? Math.floor(Number(startTimestamp) / 1e3) : Number(startTimestamp) || 0,
status: Object.assign({}, statusRaw, {
type: String(statusType || "").trim()
}),
homeTeam: ssSofaNormalizeTeam(homeRaw),
awayTeam: ssSofaNormalizeTeam(awayRaw),
homeScore: ssSofaNormalizeScore(homeScoreRaw),
awayScore: ssSofaNormalizeScore(awayScoreRaw),
tournament: Object.assign({}, tournamentRaw, {
id: tournamentId,
name: tournamentName || uniqueName,
slug: tournamentSlug,
category: category,
uniqueTournament: uniqueTournament
}),
season: raw.season || raw.seasonInfo || raw.season_info || null
});
if (sportRaw && !normalized.sport) normalized.sport = sportRaw;
return normalized;
}
function ssSofaFirstId(values) {
for (const value of values || []) {
if (value == null || typeof value === "object") continue;
const text = String(value).trim();
if (text && ![ "null", "undefined", "nan" ].includes(text.toLowerCase())) return text;
}
return "";
}
function ssSofaCompetitionInfo(input) {
const ev = ssSofaNormalizeEvent(input);
const tournament = ev.tournament && typeof ev.tournament === "object" ? ev.tournament : {};
const competition = ev.competition && typeof ev.competition === "object" ? ev.competition : {};
const unique = tournament.uniqueTournament || tournament.unique_tournament || tournament.uniqueTournamentData || tournament.unique_tournament_data || ev.uniqueTournament || ev.unique_tournament || competition.uniqueTournament || competition.unique_tournament || {};
const uniqueId = ssSofaFirstId([ unique.id, unique.uniqueTournamentId, unique.unique_tournament_id, tournament.uniqueTournamentId, tournament.uniqueTournamentID, tournament.unique_tournament_id, ev.uniqueTournamentId, ev.uniqueTournamentID, ev.unique_tournament_id, competition.uniqueTournamentId, competition.unique_tournament_id, competition.uniqueTournament && competition.uniqueTournament.id, competition.unique_tournament && competition.unique_tournament.id ]);
const tournamentId = ssSofaFirstId([ tournament.id, tournament.tournamentId, tournament.tournamentID, tournament.tournament_id, ev.tournamentId, ev.tournamentID, ev.tournament_id, competition.tournamentId, competition.tournament_id, competition.id ]);
const id = uniqueId || tournamentId;
const name = String(unique.name || unique.uniqueTournamentName || unique.unique_tournament_name || tournament.uniqueTournamentName || tournament.unique_tournament_name || tournament.name || tournament.tournamentName || tournament.tournament_name || competition.name || competition.competitionName || competition.competition_name || ev.competitionName || ev.competition_name || "").trim();
const slug = String(unique.slug || unique.uniqueTournamentSlug || unique.unique_tournament_slug || tournament.slug || tournament.tournamentSlug || tournament.tournament_slug || "").trim();
return id ? {
id: id,
level: uniqueId ? "unique_tournament" : "tournament",
name: name,
slug: slug,
verifiedField: uniqueId ? "parent_unique_tournament_id" : "event_tournament_id"
} : {
id: "",
level: "missing",
name: name,
slug: slug,
verifiedField: "missing"
};
}
