/* PART of index.html. */
function incrowdGameToEspnCompetition(g) {
if (!g) return null;
const _some = o => o && typeof o === "object" && Object.keys(o).length ? o : null;
const home = _some(g.home) || _some(g.local) || {};
const away = _some(g.away) || _some(g.road) || {};
const _hsRaw = home.score != null ? home.score : home.standingsScore;
const _asRaw = away.score != null ? away.score : away.standingsScore;
const _hsN = _hsRaw == null || typeof _hsRaw === "boolean" || String(_hsRaw).trim() === "" || !Number.isFinite(Number(_hsRaw)) || Number(_hsRaw) < 0 ? NaN : Number(_hsRaw);
const _asN = _asRaw == null || typeof _asRaw === "boolean" || String(_asRaw).trim() === "" || !Number.isFinite(Number(_asRaw)) || Number(_asRaw) < 0 ? NaN : Number(_asRaw);
const played = euroleagueGameIsPlayed(g) && bbFeedGameOver(g, home, away) && Number.isFinite(_hsN) && Number.isFinite(_asN);
const live = !played && (euroleagueGameIsLive(g) || euroleagueGameIsPlayed(g) && !bbFeedGameOver(g, home, away));
const quarter = live ? bbLiveQuarter(home, away) : 0;
const clock = live ? bbLiveFeedClock(euroleagueDisplayClock(g), quarter) : played ? euroleagueDisplayClock(g) : "";
const halfTime = live && quarter === 2 && /\bHT\b|HALF|\bEND\b|\bBREAK\b/i.test(clock);
const homeClub = home.club || home;
const awayClub = away.club || away;
const _shown = played ? 9 : quarter;
const homeLs = euroleagueQuartersToLinescores(home).slice(0, _shown);
const awayLs = euroleagueQuartersToLinescores(away).slice(0, _shown);
return {
id: String(g.id || g.identifier || g.code || ""),
status: {
displayClock: clock,
period: played ? Math.max(4, homeLs.length, awayLs.length) : quarter,
type: {
completed: !!played,
state: played ? "post" : live ? "in" : "pre",
name: played ? "STATUS_FINAL" : halfTime ? "STATUS_HALFTIME" : live ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
description: played ? "Final" : halfTime ? "Halftime" : live ? "In Progress" : "Scheduled",
shortDetail: played ? "FINAL" : live ? clock : "Sched"
}
},
competitors: [ {
homeAway: "home",
id: String(homeClub.code || home.code || home.id || ""),
score: Number.isFinite(_hsN) ? String(_hsN) : "",
team: {
id: String(homeClub.code || home.code || ""),
displayName: homeClub.name || home.name || "Home",
shortDisplayName: homeClub.abbreviatedName || home.abbreviatedName || ""
},
linescores: homeLs
}, {
homeAway: "away",
id: String(awayClub.code || away.code || away.id || ""),
score: Number.isFinite(_asN) ? String(_asN) : "",
team: {
id: String(awayClub.code || away.code || ""),
displayName: awayClub.name || away.name || "Away",
shortDisplayName: awayClub.abbreviatedName || away.abbreviatedName || ""
},
linescores: awayLs
} ]
};
}
function matchIncrowdGameByEventId(games, eventId) {
const eid = String(eventId ?? "");
if (!eid || !Array.isArray(games)) return null;
for (const k of [ "id", "identifier", "code" ]) {
const hit = games.filter(g => g && String(g[k] ?? "") === eid);
if (hit.length) return hit.length === 1 ? hit[0] : null;
}
return null;
}
