/* PART of index.html. */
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
