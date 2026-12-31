/* PART of index.html. */
function updateLeagueVolCache(league, values, sampleIds, teamId = null) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
if (!key) return;
if (!Array.isArray(values) || !Array.isArray(sampleIds)) return;
if (values.length !== sampleIds.length) return;
if (teamId == null || String(teamId).trim() === "") {
engineDebug("updateLeagueVolCache skipped a score without a team identity", {
league: key
});
return;
}
const samples = [];
for (let i = 0; i < values.length; i++) {
const value = Number(values[i]);
const rawId = sampleIds[i];
if (!bbStrictFinite(value) || value <= 0 || rawId == null || String(rawId).trim() === "") continue;
const _volTeam = String(teamId).trim();
samples.push({
value: value,
id: _volTeam + "|" + String(rawId),
teamKey: bbCyrb53(_volTeam).toString(36)
});
}
if (!samples.length) return;
const cache = loadVolCache();
const entry = cache[key] || {
n: 0,
mean: 0,
m2: 0,
seenOrder: [],
seenHashVersion: VOL_CACHE_SEEN_HASH_VERSION
};
if (!entry.teamStats || typeof entry.teamStats !== "object" || Array.isArray(entry.teamStats)) entry.teamStats = {};
const sound = r => { if (![ r.n, r.mean, r.m2 ].every(Number.isFinite) || r.n < 0 || r.m2 < 0) { r.n = 0; r.mean = 0; r.m2 = 0; } };
sound(entry);
if (!Array.isArray(entry.seenOrder)) entry.seenOrder = entry.seen && typeof entry.seen === "object" ? Object.keys(entry.seen) : [];
delete entry.seen;
const mustHashExistingIds = entry.seenHashVersion !== VOL_CACHE_SEEN_HASH_VERSION;
const normalizedOrder = [];
const normalizedSet = new Set;
for (const rawSeenId of entry.seenOrder) {
if (rawSeenId == null || String(rawSeenId).trim() === "") continue;
const seenId = mustHashExistingIds ? bbCyrb53(String(rawSeenId)).toString(36) : String(rawSeenId);
if (normalizedSet.has(seenId)) continue;
normalizedSet.add(seenId);
normalizedOrder.push(seenId);
}
entry.seenOrder = normalizedOrder.slice(-VOL_CACHE_MAX_SEEN_IDS);
entry.seenHashVersion = VOL_CACHE_SEEN_HASH_VERSION;
const seenSet = new Set(entry.seenOrder);
samples.forEach(({value: value, id: id, teamKey: teamKey}) => {
const sid = bbCyrb53(String(id)).toString(36);
if (seenSet.has(sid)) return;
seenSet.add(sid);
entry.seenOrder.push(sid);
const team = entry.teamStats[teamKey] || (entry.teamStats[teamKey] = {
n: 0,
mean: 0,
m2: 0,
updatedAt: null
});
sound(team);
if (team.n < VOL_CACHE_MAX_SAMPLES) {
team.n += 1;
const td = value - team.mean;
team.mean += td / team.n;
team.m2 += td * (value - team.mean);
} else {
const alphaTeam = 1 / VOL_CACHE_MAX_SAMPLES;
const td = value - team.mean;
team.mean += alphaTeam * td;
const teamVariance = team.n > 1 ? team.m2 / (team.n - 1) : 0;
const nextTeamVariance = (1 - alphaTeam) * (teamVariance + alphaTeam * td * td);
team.m2 = nextTeamVariance * (VOL_CACHE_MAX_SAMPLES - 1);
}
team.updatedAt = (new Date).toISOString();
if (Object.keys(entry.teamStats).length > 300) {
const oldestTeam = Object.keys(entry.teamStats).sort((a, b) => Date.parse(entry.teamStats[a]?.updatedAt || "") - Date.parse(entry.teamStats[b]?.updatedAt || ""))[0];
if (oldestTeam && oldestTeam !== teamKey) delete entry.teamStats[oldestTeam];
}
if (entry.n >= VOL_CACHE_MAX_SAMPLES) {
const alpha = 1 / VOL_CACHE_MAX_SAMPLES;
const d = value - entry.mean;
entry.mean += alpha * d;
const variance = entry.n > 1 ? entry.m2 / (entry.n - 1) : 0;
const nextVar = (1 - alpha) * (variance + alpha * d * d);
entry.m2 = nextVar * (VOL_CACHE_MAX_SAMPLES - 1);
return;
}
entry.n += 1;
const delta = value - entry.mean;
entry.mean += delta / entry.n;
const delta2 = value - entry.mean;
entry.m2 += delta * delta2;
});
if (entry.seenOrder.length > VOL_CACHE_MAX_SEEN_IDS) {
entry.seenOrder = entry.seenOrder.slice(-VOL_CACHE_MAX_SEEN_IDS);
}
entry.updatedAt = (new Date).toISOString();
cache[key] = entry;
