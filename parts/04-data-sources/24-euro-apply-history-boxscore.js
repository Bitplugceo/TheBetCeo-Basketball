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
