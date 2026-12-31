/* PART of index.html. */
let g_bbTmBackfillController = null;
function bbTmScoreFromCompetition(competition, homeId, league) {
const comps = competition && competition.competitors || [];
if (!bbIsCompetitionFinalStatus(competition) || bbEspnNotPlayed(competition && competition.status)) return null;
const home = comps.find(c => c && c.homeAway === "home") || comps[0];
const away = comps.find(c => c && c.homeAway === "away") || comps[1];
if (!home || !away) return null;
const val = v => bbWholeScore(v), upTo = (h, all) => h != null && h <= all ? h : null;
const sH = val(home.score), sA = val(away.score);
if (!(sH > 0 && sA > 0)) return null;
const id = String(homeId == null ? "" : homeId);
if (!id) return null;
let aIsHome;
if (id === String(home.id == null ? "" : home.id)) aIsHome = true; else if (id === String(away.id == null ? "" : away.id)) aIsHome = false; else return null;
const ls = c => (Array.isArray(c.linescores) ? c.linescores : []).map(val);
const lh = ls(home), la = ls(away);
const halves = getLeagueRegulationPeriods(league) === 2, firstHalf = x => halves ? x.length >= 2 && Number.isFinite(x[0]) ? x[0] : null : x.length >= 4 && Number.isFinite(x[0] + x[1]) ? x[0] + x[1] : null;
const h1h = upTo(firstHalf(lh), sH), h1a = upTo(firstHalf(la), sA);
return aIsHome ? {
a: sH,
b: sA,
h1a: h1h,
h1b: h1a
} : {
a: sA,
b: sH,
h1a: h1a,
h1b: h1h
};
}
function bbTmBackfillCandidates(picks, attempted, now) {
const byEvent = new Map;
(picks || []).forEach(p => {
if (!p || !p.eventId || !bbTmIsSettled(p) || bbEarlySettled(p)) return;
const k = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()) + "|" + String(p.eventId);
const e = byEvent.get(k) || {
key: k,
league: p.league,
eventId: p.eventId,
homeId: p.homeId,
picks: [],
has: false
};
if (p.gameScore && bbTmNum(p.gameScore.a) > 0 && bbTmNum(p.gameScore.b) > 0) e.has = true;
if (!e.homeId && p.homeId) e.homeId = p.homeId;
e.picks.push(p);
byEvent.set(k, e);
});
const retryMs = 3 * 864e5;
return [ ...byEvent.values() ].filter(e => !e.has && e.homeId && !(attempted[e.key] <= now && now - attempted[e.key] < retryMs));
}
