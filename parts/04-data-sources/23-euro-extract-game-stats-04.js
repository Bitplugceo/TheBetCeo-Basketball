/* PART of index.html. */
const BB_EURO_BOXSCORE_CACHE_MAX = 3e3;
/* LOCKED INPUT bbEuroPersistentBoxscoreCache: owner order, do not change. */
function bbEuroPersistentBoxscoreCache() {
if (window.__bbEuroPersistentBoxscoreCache) return window.__bbEuroPersistentBoxscoreCache;
const map = new Map;
try {
const raw = localStorage.getItem(BB_EURO_BOXSCORE_CACHE_KEY);
const obj = raw ? JSON.parse(raw) : {};
Object.keys(obj || {}).forEach(k => {
const v = obj[k];
const part = k.split("|");
if (v && v.ok === true && v.home && v.away && typeof v.overtimeVerified === "boolean" && String(v.seasonCode || "").toUpperCase() === part[1] && String(v.gameCode ?? "") === part[2]) map.set(k, v);
});
} catch (_e) {}
window.__bbEuroPersistentBoxscoreCache = map;
return map;
}
/* END LOCKED INPUT */
/* the two clubs of a boxscore are the two of the game, home first */
function bbEuroBoxscoreIsGame(box, game) {
const up = v => String(v || "").trim().toUpperCase();
return up(box.homeCode) === up(bbEuroGameSideCode(game.home || game.local)) && up(box.awayCode) === up(bbEuroGameSideCode(game.away || game.road));
}
/* LOCKED INPUT bbEuroReadCachedGameBoxscore: owner order, do not change. */
function bbEuroReadCachedGameBoxscore(game, competition) {
const key = bbEuroBoxscoreCacheKey(game, competition);
if (!key) return null;
const memory = window.__bbEuroGameBoxscoreCache || (window.__bbEuroGameBoxscoreCache = new Map);
const saved = bbEuroPersistentBoxscoreCache();
/* a copy whose overtime could not be proven is asked for again after seven days */
const fresh = r => r.overtimeVerified !== false || Date.now() - (Number(r.cachedAt) || 0) < 7 * 24 * 60 * 60 * 1e3;
const direct = memory.get(key);
if (direct && typeof direct.then !== "function" && direct.ok === true) {
if (!bbEuroBoxscoreIsGame(direct, game)) memory.delete(key); else if (fresh(direct)) return direct;
}
const hit = saved.get(key);
if (hit && !bbEuroBoxscoreIsGame(hit, game)) {
saved.delete(key);
return null;
}
if (hit && fresh(hit)) {
memory.set(key, hit);
return hit;
}
return null;
}
/* END LOCKED INPUT */
