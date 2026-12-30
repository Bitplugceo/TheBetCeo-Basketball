/* PART of index.html. */
/* LOCKED INPUT bbEuroBuildTargetFixtureMeta: owner order, do not change. */
function bbEuroBuildTargetFixtureMeta(league, selectedFixture) {
const ds = selectedFixture && selectedFixture.dataset || {};
const ev = typeof window !== "undefined" && window.__autoFetchEventMeta || {};
const eventId = String(selectedFixture && selectedFixture.value || ev.eventId || "");
const meta = {
eventId: eventId,
homeTeam: String(ds.home || ""),
awayTeam: String(ds.away || ""),
competitionId: null,
competitionName: String(ds.competitionName || ev.competitionName || ""),
seasonId: String(ds.feedSeasonCode || ds.seasonId || ev.seasonId || "") || null,
seasonType: null,
tournamentId: null,
venueId: ds.venueId || null,
venueName: ds.venueName || ds.venue || null,
neutralSite: ds.neutralSite === "true" ? true : ds.neutralSite === "false" ? false : null
};
try {
const probe = {
id: eventId,
__bbSourceProvider: String(ds.feedProvider || ""),
__bbFeedCompetitionCode: String(ds.feedCompetitionCode || ""),
__bbSeasonCode: String(ds.feedSeasonCode || "")
};
const scope = typeof bbH2HVerifyIncrowdEuroFeedScope === "function" ? bbH2HVerifyIncrowdEuroFeedScope(probe, league) : {
verified: false
};
if (scope && scope.verified === true) {
meta.id = eventId;
meta.feedScopeVerified = true;
meta.feedScopeProvider = "incrowd-euro:" + scope.competitionCode;
meta.feedScopeKey = scope.key;
meta.feedCompetitionCode = scope.competitionCode;
meta.feedSeasonCode = scope.seasonCode;
meta.seasonId = scope.seasonCode;
}
} catch (_eEuroMeta) {}
return meta;
}
/* END LOCKED INPUT */
/* Design: a game that only a bookmaker lists carries no season of the league's own feed, so the finished games of both teams would count as games of another
   competition, the second half would stay empty and every market would end as NO PLAY. The feed's own entry of the same two teams, not played yet and closest in
   time, gives the game its competition and season. */
function bbEuroGiveFeedIdentity(option, league, codeA, codeB, games) {
const ds = option && option.dataset;
if (!ds || ds.feedSeasonCode && ds.feedProvider && ds.feedCompetitionCode) return false;
const start = bbParseEventTimeMs(ds.eventDate);
if (!Number.isFinite(start) || !codeA || !codeB) return false;
let best = null, bestGap = 48 * 3600e3;
for (const g of games || []) {
if (!g || euroleagueGameIsPlayed(g)) continue;
const h = bbEuroGameSideCode(g.home || g.local), a = bbEuroGameSideCode(g.away || g.road);
if (!(h === codeA && a === codeB || h === codeB && a === codeA)) continue;
const gap = Math.abs(bbParseEventTimeMs(g.date) - start);
if (gap < bestGap) {
best = g;
bestGap = gap;
}
}
if (!best || !bbH2HVerifyIncrowdEuroFeedScope(best, league).verified) return false;
ds.feedSeasonCode = String(best.__bbSeasonCode);
ds.feedProvider = String(best.__bbSourceProvider);
ds.feedCompetitionCode = String(best.__bbFeedCompetitionCode);
ds.sourceEventId = String(best.id || best.identifier || "");
return true;
}
