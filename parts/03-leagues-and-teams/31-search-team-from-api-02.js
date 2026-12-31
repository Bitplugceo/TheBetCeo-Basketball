/* PART of index.html. */
/* LOCKED INPUT fetchLeagueTeamCatalog: owner order, do not change. */
async function fetchLeagueTeamCatalog(league) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
if (lk === "korea_kbl" && typeof fetchKblTeams === "function") {
if (_teamCatalogCache.has(lk)) return _teamCatalogCache.get(lk);
const promise = (async () => {
const clubs = await fetchKblTeams();
return (clubs || []).filter(c => c && c.code && c.name).map(c => ({
id: String(c.code),
name: String(c.name)
})).sort((a, b) => a.name.localeCompare(b.name));
})().catch(err => {
_teamCatalogCache.delete(lk);
logDebug("fetchLeagueTeamCatalog kbl failed", err);
return [];
});
const kblWrapped = promise.then(rows => {
if (!Array.isArray(rows) || !rows.length) _teamCatalogCache.delete(lk);
return rows;
});
cacheSet(_teamCatalogCache, lk, kblWrapped);
return kblWrapped;
}
if ((lk === "euroleague" || lk === "eurocup") && typeof fetchEuroleagueClubs === "function") {
if (_teamCatalogCache.has(lk)) return _teamCatalogCache.get(lk);
const promise = (async () => {
const seasons = typeof getEuroleagueSeasonCodes === "function" ? getEuroleagueSeasonCodes(lk) : {
primary: (lk === "eurocup" ? "U" : "E") + (new Date).getFullYear(),
competition: lk === "eurocup" ? "U" : "E"
};
const clubs = await fetchEuroleagueClubs(seasons.primary, seasons.competition);
return (clubs || []).filter(c => c && c.code && c.name).map(c => ({
id: String(c.code),
name: String(c.name)
})).sort((a, b) => a.name.localeCompare(b.name));
})().catch(err => {
_teamCatalogCache.delete(lk);
logDebug("fetchLeagueTeamCatalog incrowd-euro failed", err);
return [];
});
const euroWrapped = promise.then(rows => {
if (!Array.isArray(rows) || !rows.length) _teamCatalogCache.delete(lk);
return rows;
});
cacheSet(_teamCatalogCache, lk, euroWrapped);
return euroWrapped;
}
const base = getLeagueBase(league);
if (!base) return [];
if (_teamCatalogCache.has(lk)) return _teamCatalogCache.get(lk);
const promise = (async () => {
const data = await proxyFetch(base + "/teams?limit=500");
const leagues = data?.sports?.[0]?.leagues || [];
let teams = [];
for (const lg of leagues) teams = teams.concat(lg?.teams || []);
if (!teams.length) teams = data?.teams || [];
const seen = new Set;
const out = [];
for (const item of teams) {
const t = item.team || item;
const id = String(t?.id || "");
const name = t?.displayName || t?.shortDisplayName || t?.name || "";
if (!id || !name) continue;
const key = id + "::" + normalizeTeamName(name);
if (seen.has(key)) continue;
seen.add(key);
out.push({
id: id,
name: name
});
}
out.sort((a, b) => a.name.localeCompare(b.name));
return out;
})().catch(err => {
_teamCatalogCache.delete(lk);
logDebug("fetchLeagueTeamCatalog failed", err);
return [];
});
const espnWrapped = promise.then(rows => {
if (!Array.isArray(rows) || !rows.length) _teamCatalogCache.delete(lk);
return rows;
});
cacheSet(_teamCatalogCache, lk, espnWrapped);
return espnWrapped;
}
/* END LOCKED INPUT */
function highlight(name, query) {
const rawQ = String(query || "").trim();
if (!rawQ) return safeText(name);
const text = String(name || ""), m = new RegExp(rawQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").exec(text);
if (!m) return safeText(name);
return safeText(text.slice(0, m.index)) + "<strong>" + safeText(m[0]) + "</strong>" + safeText(text.slice(m.index + m[0].length));
}
