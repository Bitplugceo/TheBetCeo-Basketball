/* PART of index.html. */
function setManualSource(side, bucket) {
if (bucket) {
g_fetchMeta[side][bucket] = {
source: "manual"
};
} else {
g_fetchMeta[side] = {
ft: {
source: "manual"
},
h1: {
source: "manual"
}
};
}
}
function normalizeId(raw) {
if (raw === null || raw === undefined) return "";
const s = String(raw);
const bare = v => v.replace(/^0+(?=\d)/, "");
const tMatch = s.match(/t:(\d+)/);
if (tMatch) return bare(tMatch[1]);
const groups = s.match(/\d+/g) || [];
return groups.length === 1 ? bare(groups[0]) : s.trim();
}
function matchesTeam(competitor, teamId) {
const tid = normalizeId(teamId);
if (!competitor || !tid) return false;
if (normalizeId(competitor.team?.id) === tid) return true;
if (normalizeId(competitor.team?.uid) === tid) return true;
if (normalizeId(competitor.uid) === tid) return true;
if (normalizeId(competitor.id) === tid) return true;
return false;
}
const _proxyFetchCache = new Map;
const PROXY_FETCH_CACHE_MAX = 200;
const _bbRdInflight = new Map;
const _bbRdDirectBlocked = new Map;
