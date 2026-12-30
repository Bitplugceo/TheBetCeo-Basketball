/* PART of index.html. */
/* LOCKED INPUT bbEuroPersistGameBoxscore: owner order, do not change. */
function bbEuroPersistGameBoxscore(key, record) {
if (!key || !record || record.ok !== true) return;
try {
const map = bbEuroPersistentBoxscoreCache();
map.set(key, record);
if (map.size > BB_EURO_BOXSCORE_CACHE_MAX) {
const rows = Array.from(map.entries()).sort((a, b) => (Number(a[1].cachedAt) || 0) - (Number(b[1].cachedAt) || 0));
while (map.size > BB_EURO_BOXSCORE_CACHE_MAX && rows.length) map.delete(rows.shift()[0]);
}
const obj = {};
map.forEach((v, k) => {
obj[k] = v;
});
localStorage.setItem(BB_EURO_BOXSCORE_CACHE_KEY, JSON.stringify(obj));
} catch (e) {
try {
if (typeof engineDebug === "function") engineDebug("EuroLeague boxscore cache persistence skipped", String(e && e.message || e));
} catch (_e) {}
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroFetchGameBoxscore: owner order, do not change. */
async function bbEuroFetchGameBoxscore(game, competition) {
/* the same numbers as the saved copy is kept under */
const key = bbEuroBoxscoreCacheKey(game, competition), [ comp = "", season = "", gameCode = "" ] = key.split("|");
if (!season || !gameCode) return {
ok: false,
reason: "EuroLeague seasonCode/gameCode missing; UUID is not a valid boxscore key."
};
const cache = window.__bbEuroGameBoxscoreCache || (window.__bbEuroGameBoxscoreCache = new Map);
const hit = bbEuroReadCachedGameBoxscore(game, comp);
if (hit) return hit;
const pending = cache.get(key);
if (pending && typeof pending.then === "function") return pending;
const promise = (async () => {
const urls = [ "https://api-live.euroleague.net/v2/competitions/" + encodeURIComponent(comp) + "/seasons/" + encodeURIComponent(season) + "/games/" + encodeURIComponent(gameCode) + "/stats", "https://live.euroleague.net/api/Boxscore?gamecode=" + encodeURIComponent(gameCode) + "&seasoncode=" + encodeURIComponent(season) ];
const errors = [];
for (const url of urls) {
try {
const payload = await proxyFetch(url, 12e3);
const parsed = bbEuroExtractGameStats(payload && (payload.data || payload), game);
if (parsed.ok) {
const overtime = bbEuroOvertimeStatus(game, payload && (payload.data || payload));
const record = {
...parsed,
seasonCode: season,
gameCode: gameCode,
cachedAt: Date.now(),
overtimeValue: overtime,
overtimeVerified: typeof overtime === "boolean",
provider: url.indexOf("api-live.euroleague.net") >= 0 ? "euroleague-api-live-v2" : "euroleague-live-boxscore"
};
delete record.payload;
bbEuroPersistGameBoxscore(key, record);
return record;
}
errors.push(parsed.reason || "unrecognized team boxscore shape");
} catch (error) {
const message = String(error && error.message || error);
errors.push(message);
if (/\b429\b|too many requests|rate.?limit/i.test(message)) break;
}
}
return {
ok: false,
reason: errors.join("; ") || "EuroLeague game boxscore unavailable.",
seasonCode: season,
gameCode: gameCode
};
})();
cache.set(key, promise);
const result = await promise;
if (result && result.ok === true) cache.set(key, result); else cache.delete(key);
return result;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroApplyHistoryBoxscore: owner order, do not change. */
function bbEuroApplyHistoryBoxscore(game, box, league) {
if (!game || !box || box.ok !== true) return false;
const overtime = typeof box.overtimeValue === "boolean" ? box.overtimeValue : null;
const homeCode = bbEuroGameSideCode(game.home || game.local), awayCode = bbEuroGameSideCode(game.away || game.road);
if (!homeCode || !awayCode || homeCode === awayCode || !bbEuroBoxscoreIsGame(box, game)) return false;
const hInputs = bbPaceAuditReadInputs(box.home), aInputs = bbPaceAuditReadInputs(box.away);
const hm = Number(game.home?.score ?? game.local?.score), am = Number(game.away?.score ?? game.road?.score), regMinutes = getLeagueRegulationMinutes(league);
const euroCompetitionId = bbH2HEventCompetitionId(game) || null;
const euroFeedScope = bbH2HVerifyIncrowdEuroFeedScope(game, league);
const euroPaceCompetitionId = euroCompetitionId || (euroFeedScope.verified ? "feed:" + euroFeedScope.key : "");
const euroSeasonId = String(game.seasonId || game.__bbSeasonCode || game.seasonCode || "");
let advancedHome = null, advancedAway = null;
if (hInputs.complete && aInputs.complete && overtime === false) {
try {
advancedHome = calculateAdvancedMetrics(box.home, box.away, hm, am, regMinutes, league, euroPaceCompetitionId, euroSeasonId);
advancedAway = calculateAdvancedMetrics(box.away, box.home, am, hm, regMinutes, league, euroPaceCompetitionId, euroSeasonId);
} catch (_calcEuro) {}
}
game.__bbPaceAuditByClub = game.__bbPaceAuditByClub || {};
const euroScopeArgs = euroFeedScope.verified ? {
paceCompetitionId: euroPaceCompetitionId,
feedScopeVerified: true,
feedScopeProvider: "incrowd-euro:" + euroFeedScope.competitionCode,
feedScopeKey: euroFeedScope.key,
feedCompetitionCode: euroFeedScope.competitionCode,
feedSeasonCode: euroFeedScope.seasonCode
} : {};
game.__bbPaceAuditByClub[homeCode] = bbBuildPaceAuditObservation(Object.assign({
eventId: String(game.id || game.identifier || ""),
date: game.date,
competitionId: euroCompetitionId,
competitionName: game.competitionName || "EuroLeague / EuroCup",
league: league,
teamId: homeCode,
opponentId: awayCode,
provider: box.provider,
completed: true,
overtime: overtime === true,
overtimeVerified: typeof overtime === "boolean",
regulationMinutes: regMinutes,
pointsFor: hm,
pointsAgainst: am,
sMapMine: box.home,
sMapOpp: box.away,
boxscorePresent: true,
teamRowsPresent: true,
advanced: !!advancedHome,
seasonId: euroSeasonId
}, euroScopeArgs));
game.__bbPaceAuditByClub[awayCode] = bbBuildPaceAuditObservation(Object.assign({
eventId: String(game.id || game.identifier || ""),
date: game.date,
competitionId: euroCompetitionId,
competitionName: game.competitionName || "EuroLeague / EuroCup",
league: league,
teamId: awayCode,
opponentId: homeCode,
provider: box.provider,
completed: true,
overtime: overtime === true,
overtimeVerified: typeof overtime === "boolean",
regulationMinutes: regMinutes,
pointsFor: am,
pointsAgainst: hm,
sMapMine: box.away,
sMapOpp: box.home,
boxscorePresent: true,
teamRowsPresent: true,
advanced: !!advancedAway,
seasonId: euroSeasonId
}, euroScopeArgs));
bbEuroRefreshCurrentAdvancedRows(game, league);
return true;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroRefreshCurrentAdvancedRows: owner order, do not change. */
function bbEuroRefreshCurrentAdvancedRows(game, league) {
try {
const root = typeof AppState !== "undefined" ? AppState.context?.data : null;
if (!root || String(root.league || root.leagueKey || "").toLowerCase() !== String(league || "").toLowerCase()) return;
const id = String(game.id || game.identifier || "");
if (!id) return;
[ "A", "B" ].forEach(side => {
const data = root[side], overall = data && data.overall;
if (!overall || !Array.isArray(overall.overallGameRows)) return;
let changed = false;
const targetPools = [ overall.overallGameRows, overall.overallGameRows5 ].filter(Array.isArray);
targetPools.forEach(pool => pool.forEach(row => {
if (String(row.eventId || "") !== id) return;
const code = String(row.teamId || "").toUpperCase();
const audit = game.__bbPaceAuditByClub && game.__bbPaceAuditByClub[code];
if (audit) {
row.paceAudit = audit;
changed = true;
}
}));
if (changed) {
const source5 = Array.isArray(overall.overallGameRows5) && overall.overallGameRows5.length ? overall.overallGameRows5 : overall.overallGameRows;
overall.paceAuditRows = source5.map(r => r.paceAudit).filter(Boolean);
data.ortg5 = overall.overallGameRows.filter(r => r.paceAudit?.status === "available").map(r => r.paceAudit.metrics.ortg).slice(0, 20);
data.drtg5 = overall.overallGameRows.filter(r => r.paceAudit?.status === "available").map(r => r.paceAudit.metrics.drtg).slice(0, 20);
data.pace5 = overall.overallGameRows.filter(r => r.paceAudit?.status === "available").map(r => r.paceAudit.metrics.pacePer48).slice(0, 20);
}
});
} catch (_e) {}
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroScheduleHistoryBoxscores: owner order, do not change. */
function bbEuroScheduleHistoryBoxscores(jobs, onSettled) {
const state = window.__bbEuroBoxscoreQueue || (window.__bbEuroBoxscoreQueue = {
jobs: [],
keys: new Set,
retryAfter: new Map,
running: false,
lastRequestAt: 0,
requests: 0,
completed: 0,
failed: 0
});
if (!state.retryAfter) state.retryAfter = new Map;
(jobs || []).forEach(job => {
const key = bbEuroBoxscoreCacheKey(job.game, job.competition);
const retryAt = state.retryAfter.get(key) || 0;
if (!key || state.keys.has(key) || retryAt > Date.now() || bbEuroReadCachedGameBoxscore(job.game, job.competition)) return;
state.keys.add(key);
state.jobs.push({
...job,
key: key,
onSettled: onSettled
});
});
if (state.running || !state.jobs.length) return state;
const pump = async () => {
if (state.running) return;
state.running = true;
try {
while (state.jobs.length) {
const job = state.jobs.shift();
const wait = Math.max(0, 650 - (Date.now() - state.lastRequestAt));
if (wait) await new Promise(resolve => setTimeout(resolve, wait));
let _okLog = false;
try {
const box = await bbEuroFetchGameBoxscore(job.game, job.competition);
state.lastRequestAt = Date.now();
state.requests++;
if (box.ok && bbEuroApplyHistoryBoxscore(job.game, box, job.league)) {
state.completed++;
state.retryAfter.delete(job.key);
try {
if (typeof job.onSettled === "function") job.onSettled();
} catch (_onSettledErr) {}
} else {
state.failed++;
state.retryAfter.set(job.key, Date.now() + 5 * 60 * 1e3);
}
_okLog = !!box.ok;
} catch (_jobErr) {
state.failed++;
try {
if (typeof engineDebug === "function") engineDebug("EuroLeague boxscore job threw", {
key: job.key,
error: String(_jobErr && _jobErr.message || _jobErr)
});
} catch (_e) {}
} finally {
state.keys.delete(job.key);
}
try {
if (typeof engineDebug === "function") engineDebug("EuroLeague background boxscore enrichment", {
key: job.key,
ok: _okLog,
completed: state.completed,
failed: state.failed,
queued: state.jobs.length
});
} catch (_e) {}
}
} finally {
state.running = false;
}
};
Promise.resolve().then(pump).catch(e => {
state.running = false;
try {
engineDebug("EuroLeague boxscore background queue failed", String(e && e.message || e));
} catch (_e) {}
});
return state;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroAttachHistoryBoxscores: owner order, do not change. */
async function bbEuroAttachHistoryBoxscores(allGames, teamCodes, league, asOfOverride, excludeGameId, onSettled) {
const games = Array.isArray(allGames) ? allGames : [], wanted = new Set((teamCodes || []).map(x => String(x || "").toUpperCase()).filter(Boolean));
const root = typeof AppState !== "undefined" ? AppState.context?.data : null;
const cutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(asOfOverride, root) : NaN;
if (!wanted.size || !Number.isFinite(cutoff)) return {
requested: 0,
attached: 0,
failed: 0,
queued: 0,
reason: "verified_fixture_cutoff_or_team_identity_missing"
};
const byId = new Map;
for (const g of games) {
if (!g || !euroleagueGameIsPlayed(g)) continue;
const id = String(g.id || g.identifier || "");
if (!id || id === String(excludeGameId || "")) continue;
const dt = bbParseEventTimeMs(g.date);
if (!Number.isFinite(dt) || dt <= 0 || dt >= cutoff) continue;
const hc = bbEuroGameSideCode(g.home || g.local), ac = bbEuroGameSideCode(g.away || g.road);
if (!wanted.has(hc) && !wanted.has(ac)) continue;
byId.set([ g.__bbSeasonCode || g.seasonCode || "", g.gameCode ?? g.code ?? "", id, hc, ac, g.date || "" ].join("|"), g); /* two games with one number stay two */
}
const candidates = [];
for (const code of wanted) {
const rows = Array.from(byId.values()).filter(g => bbEuroGameSideCode(g.home || g.local) === code || bbEuroGameSideCode(g.away || g.road) === code).sort((a, b) => bbParseEventTimeMs(b.date) - bbParseEventTimeMs(a.date)).slice(0, 20);
rows.forEach(g => {
if (!candidates.includes(g)) candidates.push(g);
});
}
const competition = String(league || "").toLowerCase().includes("cup") ? "U" : "E";
let attached = 0, failed = 0;
const jobs = [];
for (const game of candidates) {
const cached = bbEuroReadCachedGameBoxscore(game, competition);
if (cached) {
if (bbEuroApplyHistoryBoxscore(game, cached, league)) attached++; else failed++;
} else jobs.push({
game: game,
competition: competition,
league: league
});
}
/* only games that really wait in the row are called waiting */
const row = bbEuroScheduleHistoryBoxscores(jobs, onSettled), waiting = jobs.filter(j => row.keys.has(bbEuroBoxscoreCacheKey(j.game, j.competition))).length;
failed += jobs.length - waiting;
return {
requested: candidates.length,
attached: attached,
failed: failed,
queued: waiting,
source: "persistent cached verified EuroLeague per-game boxscores; uncached history enriched sequentially in background",
doesNotDelayScoreFetch: true,
cacheKey: "competition|seasonCode|gameCode",
maxCacheEntries: BB_EURO_BOXSCORE_CACHE_MAX,
minimumRequestIntervalMs: 650
};
}
/* END LOCKED INPUT */
