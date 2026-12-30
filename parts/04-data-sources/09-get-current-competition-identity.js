/* PART of index.html. */
function bbCoerceSeasonType(v) {
if (v == null || v === "") return null;
const n = Number(v);
return n === 1 || n === 2 || n === 3 ? n : null;
}
function bbSeasonTypeLabel(t) {
const n = bbCoerceSeasonType(t);
return n === 1 ? "preseason" : n === 2 ? "regular season" : n === 3 ? "playoffs" : "";
}
function getCurrentCompetitionIdentity(league, contextRoot = null) {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const meta = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {};
const raw = root?.competition || root?.fixtureCompetition || meta?.competition || meta?.comp || meta?.dataset?.competition || null;
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || root?.league || "") : String(league || root?.league || "").toLowerCase().trim();
const candidates = [ raw?.seasonType?.type, raw?.seasonType, raw?.season?.type, meta?.seasonType?.type, meta?.seasonType, typeof window !== "undefined" ? window.__bbResolvedSeasonType : null ];
let seasonType = null;
for (let i = 0; i < candidates.length && seasonType == null; i++) seasonType = bbCoerceSeasonType(candidates[i]);
if (seasonType == null) {
try {
const types = getLeagueFetchRulesForLeague(lk)?.h2hScheduleTypes || null;
if (Array.isArray(types) && types.length === 1) seasonType = bbCoerceSeasonType(types[0]);
} catch (_eLk) {}
}
let verifiedEuroFeedId = null;
if (lk === "euroleague" || lk === "eurocup") {
const fixtureCandidates = [ root?.fixtureMeta, root?.fixture, root?.matchMeta, meta ];
for (const fixtureCandidate of fixtureCandidates) {
if (!fixtureCandidate || typeof fixtureCandidate !== "object") continue;
const scope = typeof bbH2HVerifyIncrowdEuroFeedScope === "function" ? bbH2HVerifyIncrowdEuroFeedScope(fixtureCandidate, lk) : null;
if (scope && scope.verified === true && scope.key) {
verifiedEuroFeedId = "feed:" + scope.key;
break;
}
}
/* Design: every finished game of these two leagues comes from their own feed. A bookmaker's number for the league stands in none of them, so the chosen league names the feed. */
if (!verifiedEuroFeedId) verifiedEuroFeedId = "feed:incrowd-euro:" + (lk === "eurocup" ? "U" : "E");
}
const idCandidates = [ verifiedEuroFeedId, (lk === "ncaa" || lk === "ncaaw") && typeof window !== "undefined" && window.__bbResolvedCompetitionId ? window.__bbResolvedCompetitionId : null, raw?.competitionId, raw?.competitionID, raw?.competition_id, raw?.tournamentId, raw?.uniqueTournamentId, meta?.competitionId, meta?.competitionID, meta?.competition_id, meta?.tournamentId, meta?.uniqueTournamentId, meta?.dataset?.competitionId, typeof getFixtureTournamentId === "function" ? getFixtureTournamentId() : null, root?.competitionId, root?.competitionID, root?.competition_id, root?.uniqueTournament?.id, root?.tournament?.uniqueTournament?.id, root?.tournament?.id, meta?.uniqueTournament?.id, meta?.tournament?.uniqueTournament?.id, meta?.tournament?.id ];
let competitionId = null;
/* Design: "basketball-usa-nba" is a name of a league from before 30 December 2026, not the number a finished game carries: with it no earlier meeting would count. */
for (const candidate of idCandidates) if ((typeof candidate === "string" || typeof candidate === "number" && Number.isFinite(candidate)) && String(candidate).trim() && !/^basketball-[a-z]/i.test(String(candidate).trim())) {
competitionId = String(candidate).trim();
break;
}
return {
seasonType: seasonType,
competitionId: competitionId,
competitionName: raw?.name || meta?.competitionName || meta?.tournamentName || null,
league: lk
};
}
function bbCompetitionClass(g) {
if (!g) return "domestic";
if (g.competitionClass) return String(g.competitionClass);
const name = String(g.competitionName || g.competition || "").toLowerCase();
if (/friendly|exhibition|all-?star/.test(name)) return "friendly";
if (/pre-?season/.test(name) || Number(g.seasonType) === 1) return "preseason";
if (/euroleague|eurocup|champions league|fiba|basketball champions|europe/.test(name)) return "european";
return "domestic";
}
