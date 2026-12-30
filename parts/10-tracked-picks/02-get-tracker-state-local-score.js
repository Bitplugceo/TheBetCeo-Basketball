/* PART of index.html. */
const ENGINE_MODEL_VERSION = "engine_v4_full_market_period_ot_scope_20261122";
const ENGINE_PIPELINE_COMPAT_ID = "pipeline_v4_full_market_period_ot_scope";
const BB_PIPELINE_COMPAT_BY_MODEL_VERSION = Object.freeze({
engine_v4_full_market_period_ot_scope_20261122: ENGINE_PIPELINE_COMPAT_ID
});
const TRACKER_LEARNING_ENABLED = true;
const TRACKER_LEGACY_BUILD_KEYS = [ "tracker_cleanup_v11_soft_live", "tracker_cleanup_v9", "tracker_cleanup_v8", "tracker_cleanup_v7", "tracker_cleanup_v6", "tracker_cleanup_v5", "tracker_cleanup_v4" ];
const ENGINE_LINE_MEMORY_STORAGE = "bb_engine_line_memory_v1";
const ENGINE_LINE_MEMORY_TTL_MS = 14 * 24 * 60 * 60 * 1e3;
function purgeLineMemoryTTL(mem) {
const out = {};
const now = Date.now();
const srcMem = mem && typeof mem === "object" ? mem : {};
Object.keys(srcMem).forEach(function(k) {
const e = srcMem[k];
if (!e) return;
const ts = Number(e.updatedAt || e.ts || 0);
if (!(ts > 0) || now - ts > ENGINE_LINE_MEMORY_TTL_MS) return;
out[k] = e;
});
return out;
}
let g_engineLineMemory = function() {
try {
const stored = JSON.parse(localStorage.getItem(ENGINE_LINE_MEMORY_STORAGE) || "null");
const raw = stored && typeof stored === "object" ? stored : {};
return purgeLineMemoryTTL(raw);
} catch (_e) {
return {};
}
}();
function getTrackerUserKey() {
if (TRACKER_FIXED_USER_KEY && TRACKER_FIXED_USER_KEY.trim()) {
const pinned = TRACKER_FIXED_USER_KEY.trim();
try {
localStorage.setItem(TRACKER_USER_KEY_STORAGE, pinned);
} catch (err) {
engineDebug("TRACKER_USER_KEY_STORAGE save failed", {
error: err?.message || String(err)
});
}
return pinned;
}
return "";
}
function getTrackerLocalStateStableKey() {
const key = getTrackerUserKey();
return key ? TRACKER_LOCAL_STATE_PREFIX + key : null;
}
function getTrackerLocalStateBuildKey(buildKey = APP_BUILD_VERSION) {
const userKey = getTrackerUserKey();
if (!userKey) return null;
return TRACKER_LOCAL_STATE_PREFIX + String(buildKey || "") + "_" + userKey;
}
function getTrackerLocalStateCandidateKeys() {
const keys = [ getTrackerLocalStateStableKey(), getTrackerLocalStateBuildKey(APP_BUILD_VERSION) ];
TRACKER_LEGACY_BUILD_KEYS.forEach(buildKey => {
keys.push(getTrackerLocalStateBuildKey(buildKey));
});
return [ ...new Set(keys.filter(Boolean)) ];
}
function getTrackerStateLocalScore(state) {
const activeRaw = Array.isArray(state?.activePicks) ? state.activePicks : [];
const archivedRaw = Array.isArray(state?.archivedPicks) ? state.archivedPicks : [];
const deleted = Array.isArray(state?.deletedSignatures) ? state.deletedSignatures : [];
const notDeleted = p => !(typeof isPickDeleted === "function" && isPickDeleted(p, deleted));
const activeValid = activeRaw.filter(notDeleted);
const archivedValid = archivedRaw.filter(notDeleted);
const all = [ ...activeValid, ...archivedValid ];
const category = p => typeof bbTrackerStatusCategory === "function" ? bbTrackerStatusCategory(p) : String(p?.resultStatus || "pending").toLowerCase();
const kinds = all.map(category), count = k => kinds.filter(x => x === k).length;
const pendingActive = kinds.slice(0, activeValid.length).filter(x => x === "pending").length;
const wins = count("win");
const losses = count("loss");
const pushes = count("push");
const settledCount = wins + losses + pushes;
const hasVerifiedFixtureIdentity = p => {
const leagueRaw = String(p?.league || "").trim();
const leagueKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueRaw) : leagueRaw.toLowerCase();
const hasKnownLeague = !!leagueKey && ![ "unknown", "unk", "other", "null", "undefined" ].includes(String(leagueKey).toLowerCase());
const timeValues = [ p?.eventDate, p?.startTime, p?.kickoffTime, p?.scheduledAt, p?.sportyKickoff ];
let hasVerifiedTime = false;
for (const rawTime of timeValues) {
if (rawTime == null || rawTime === "") continue;
const timeText = String(rawTime).trim();
const hasClock = /^\d{10,13}$/.test(timeText) || /(?:T|\s)\d{1,2}:\d{2}/.test(timeText);
if (!hasClock) continue;
const timeMs = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(rawTime) : Date.parse(timeText);
if (Number.isFinite(Number(timeMs)) && Number(timeMs) > 0) {
hasVerifiedTime = true;
break;
}
}
const homeId = String(p?.homeId || p?.teamAId || p?.homeTeamId || "").trim();
const awayId = String(p?.awayId || p?.teamBId || p?.awayTeamId || "").trim();
const idPlaceholders = new Set([ "", "0", "-", "—", "–", "nan", "?", "n/a", "na", "none", "unknown", "null", "undefined", "home", "away" ]);
const hasPairIds = !!(homeId && awayId && homeId !== awayId && !idPlaceholders.has(homeId.toLowerCase()) && !idPlaceholders.has(awayId.toLowerCase()));
const homeName = String(p?.homeTeam || p?.homeTeamName || p?.teamAName || p?.teamA || "").trim();
const awayName = String(p?.awayTeam || p?.awayTeamName || p?.teamBName || p?.teamB || "").trim();
const homeNorm = typeof bbNormTeam === "function" ? bbNormTeam(homeName).join("") : homeName.toLowerCase().replace(/[^a-z0-9]/g, "");
const awayNorm = typeof bbNormTeam === "function" ? bbNormTeam(awayName).join("") : awayName.toLowerCase().replace(/[^a-z0-9]/g, "");
const placeholders = new Set([ "", "a", "b", "home", "away", "team", "teama", "teamb", "unknown", "null", "undefined", "na", "nan", "none", "n/a" ]);
const hasNamedPair = !!(homeNorm && awayNorm && homeNorm !== awayNorm && !placeholders.has(homeNorm) && !placeholders.has(awayNorm));
return hasKnownLeague && hasVerifiedTime && (hasPairIds || hasNamedPair);
};
const known = all.map(hasVerifiedFixtureIdentity);
const fixtureIdentityCount = known.filter(Boolean).length;
const verifiedSettledCount = known.filter((k, i) => k && [ "win", "loss", "push" ].includes(kinds[i])).length;
const activeCount = activeValid.length, archivedCount = archivedValid.length, totalCount = activeCount + archivedCount;
const updatedAtMs = Date.parse(state?.updatedAt || "") || 0;
return {
hasPicks: totalCount > 0 ? 1 : 0,
pendingActive: pendingActive,
totalCount: totalCount,
settledCount: settledCount,
verifiedSettledCount: verifiedSettledCount,
wins: wins,
losses: losses,
pushes: pushes,
fixtureIdentityCount: fixtureIdentityCount,
activeCount: activeCount,
archivedCount: archivedCount,
updatedAtMs: updatedAtMs,
canon: bbTrackerStateCanonStamp({
activePicks: activeValid,
archivedPicks: archivedValid
})
};
}
function isBetterTrackerStateCandidate(nextState, bestState) {
if (!nextState) return false;
if (!bestState) return true;
const next = getTrackerStateLocalScore(nextState);
const best = getTrackerStateLocalScore(bestState);
if (next.hasPicks !== best.hasPicks) return next.hasPicks > best.hasPicks;
if (next.verifiedSettledCount !== best.verifiedSettledCount) return next.verifiedSettledCount > best.verifiedSettledCount;
if (next.fixtureIdentityCount !== best.fixtureIdentityCount) return next.fixtureIdentityCount > best.fixtureIdentityCount;
if (next.settledCount !== best.settledCount) return next.settledCount > best.settledCount;
if (next.totalCount !== best.totalCount) return next.totalCount > best.totalCount;
if (next.updatedAtMs !== best.updatedAtMs) return next.updatedAtMs > best.updatedAtMs;
if (next.wins !== best.wins) return next.wins > best.wins;
if (next.losses !== best.losses) return next.losses > best.losses;
if (next.pushes !== best.pushes) return next.pushes > best.pushes;
if (next.activeCount !== best.activeCount) return next.activeCount > best.activeCount;
if (next.archivedCount !== best.archivedCount) return next.archivedCount > best.archivedCount;
if (next.pendingActive !== best.pendingActive) return next.pendingActive < best.pendingActive;
return String(next.canon) > String(best.canon);
}
function unionDeletedSignaturesAcrossCandidates(candidates = []) {
const out = new Set;
candidates.forEach(c => {
if (c && Array.isArray(c.deletedSignatures)) {
c.deletedSignatures.forEach(s => {
if (s) out.add(String(s));
});
}
});
if (g_deletedSigLock) g_deletedSigLock.forEach(s => out.add(String(s)));
return [ ...out ];
}
function stripDeletedFromCandidate(candidate, deletedUnion) {
if (!candidate || !deletedUnion || !deletedUnion.length) return candidate;
const isGone = p => {
try {
return isPickDeleted(p, deletedUnion);
} catch (_e) {
return false;
}
};
if (Array.isArray(candidate.activePicks)) {
candidate.activePicks = candidate.activePicks.filter(p => !isGone(p));
}
if (Array.isArray(candidate.archivedPicks)) {
candidate.archivedPicks = candidate.archivedPicks.filter(p => !isGone(p));
}
candidate.deletedSignatures = [ ...new Set([ ...Array.isArray(candidate.deletedSignatures) ? candidate.deletedSignatures : [], ...deletedUnion ]) ];
return candidate;
}
async function purgeZombieTrackerStorageKeys(keepKey) {
const keys = getTrackerLocalStateCandidateKeys().filter(k => k && k !== keepKey);
if (!keys.length) return {
purged: 0
};
let purged = 0;
try {
await Promise.all(keys.map(key => _bbIdbTx("readwrite", store => {
const q = store.getKey(key);
q.onsuccess = () => { if (q.result === undefined) return; store.delete(key); purged++; };
return null;
}, 4e3).catch(() => {})));
} catch (_dbErr) {
engineDebug("purgeZombieTrackerStorageKeys: IndexedDB purge failed", {
error: _dbErr?.message || String(_dbErr)
});
}
keys.forEach(key => {
try {
if (localStorage.getItem(key) !== null) {
localStorage.removeItem(key);
purged++;
}
} catch (_lsErr) {}
});
if (purged > 0) {
engineDebug("Zombie tracker storage keys purged", {
purged: purged,
keys: keys
});
}
return {
purged: purged
};
}
let g_zombiePurgeRanThisSession = false, g_trackerReadUnsure = false;
