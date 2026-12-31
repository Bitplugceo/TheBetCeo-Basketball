/* PART of index.html. */
async function searchTeamFromAPI(base, name, league) {
const n = normalizeTeamName(name);
if (!n || n === "undefined" || n === "null" || !base || String(base).includes("/undefined")) return null;
const scoreName = candidate => {
if (!candidate) return 0;
const normalized = normalizeTeamName(candidate);
if (!normalized) return 0;
if (normalized === n) return 1;
if (typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(name, candidate)) return Math.max(.92, bbSportyNameScore2(name, candidate));
return 0;
};
try {
const data = await proxyFetch(base + "/teams?limit=500");
const leagues = data?.sports?.[0]?.leagues || [];
let teams = [];
for (const l of leagues) teams = teams.concat(l?.teams || []);
if (!teams.length) teams = data?.teams || [];
const byId = new Map;
for (const t of teams) {
const team = t.team || t;
if (team.id == null) continue;
const id = String(team.id);
const item = byId.get(id) || {
id: id,
names: new Set
};
[ team.displayName, team.shortDisplayName, team.name, team.nickname, team.location ].filter(Boolean).forEach(x => item.names.add(String(x)));
byId.set(id, item);
}
const exact = Array.from(byId.values()).filter(x => Array.from(x.names).some(nm => normalizeTeamName(nm) === n));
if (exact.length === 1 && validateTeamId(exact[0].id, league)) return exact[0].id;
if (exact.length > 1) return null;
const ranked = Array.from(byId.values()).map(x => ({
id: x.id,
score: Math.max(0, ...Array.from(x.names).map(scoreName))
})).sort((a, b) => b.score - a.score);
if (ranked.length && ranked[0].score >= .92 && (!ranked[1] || ranked[0].score - ranked[1].score >= .12) && validateTeamId(ranked[0].id, league)) return ranked[0].id;
} catch (e) {
logDebug("searchTeamFromAPI teams failed", e);
}
try {
const catalog = await fetchLeagueTeamCatalog(league);
const catalogMap = new Map((catalog || []).map(t => [ String(t.id), String(t.name || "") ]));
if (!catalogMap.size) return null;
const data = await proxyFetch("https://site.api.espn.com/apis/common/v3/search?query=" + encodeURIComponent(name) + "&limit=10&type=team&sport=basketball");
const ranked = [];
for (const r of data?.items || data?.results || []) {
const uid = r?.uid || r?.team?.uid || "";
const mUid = String(uid).match(/t:(\d+)/);
const id = mUid ? mUid[1] : r?.id || r?.team?.id ? String(r?.id || r?.team?.id) : null;
if (!id || !catalogMap.has(String(id))) continue;
const resultName = r?.displayName || r?.team?.displayName || r?.name || "";
const sc = Math.max(scoreName(resultName), scoreName(catalogMap.get(String(id))));
ranked.push({
id: String(id),
score: sc
});
}
const byId = new Map;
ranked.forEach(x => byId.set(x.id, Math.max(x.score, byId.get(x.id) || 0)));
const sorted = Array.from(byId, ([id, score]) => ({
id: id,
score: score
})).sort((a, b) => b.score - a.score);
return sorted.length && sorted[0].score >= .92 && (!sorted[1] || sorted[0].score - sorted[1].score >= .12) && validateTeamId(sorted[0].id, league) ? sorted[0].id : null;
} catch (e) {
logDebug("searchTeamFromAPI common failed", e);
return null;
}
}
