/* PART of index.html. */
/* LOCKED INPUT bbLiveFetchEspnEvents: owner order, do not change. */
async function bbLiveFetchEspnEvents(base, league, eventIds, signal) {
const found = new Map;
const urls = bbLiveEspnDateKeys(league, eventIds).map(k => bbEspnScoreboardUrl(base, k, league));
const boards = await Promise.all(urls.map(u => bbLiveFetchJson(u, signal, 8e3).catch(() => null)));
boards.forEach(data => {
(data && data.events || []).forEach(ev => {
const id = String(ev && ev.id || "");
if (id && eventIds.has(id) && !found.has(id)) found.set(id, ev);
});
});
const missing = [ ...eventIds ].filter(id => /^\d+$/.test(String(id)) && !found.has(String(id)));
await Promise.all(missing.map(async id => {
const d = await bbLiveFetchJson(base + "/summary?event=" + encodeURIComponent(id), signal, 8e3).catch(() => null);
const comp = d && d.header && d.header.competitions && d.header.competitions[0];
if (comp && comp.status) found.set(String(id), {
id: String(id),
competitions: [ comp ]
});
}));
return [ ...found.values() ];
}
/* END LOCKED INPUT */
function getTrackedLeagueApiBase(league) {
const l = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
if (l === "euroleague" || l === "eurocup") return "";
if (l === "korea_kbl") return "";
const slug = getEspnLeagueSlug(l);
return slug ? "https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug : "";
}
function getLeagueBase(league) {
const slug = getEspnLeagueSlug(league);
if (!slug) return "";
return "https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug;
}
/* LOCKED INPUT bbTmFetchCompetition: owner order, do not change. */
async function bbTmFetchCompetition(league, eventId) {
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) {
return typeof fetchIncrowdEuroCompetitionForEvent === "function" ? await fetchIncrowdEuroCompetitionForEvent(league, eventId) : null;
}
if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) {
return typeof fetchKblCompetitionForEvent === "function" ? await fetchKblCompetitionForEvent(league, eventId) : null;
}
if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) {
return typeof fetchSportradarCompetitionForEvent === "function" ? await fetchSportradarCompetitionForEvent(league, eventId) : null;
}
const base = typeof getTrackedLeagueApiBase === "function" ? getTrackedLeagueApiBase(league) : "";
if (!base || typeof proxyFetch !== "function") return null;
if (!/^\d+$/.test(String(eventId || ""))) return null;
const data = await proxyFetch(base + "/summary?event=" + encodeURIComponent(eventId), 6e3).catch(() => null);
return data && data.header && data.header.competitions && data.header.competitions[0] || null;
}
/* END LOCKED INPUT */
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
function closeDrop(dropId) {
const drop = document.getElementById(dropId);
if (drop) {
drop.style.display = "none";
drop.innerHTML = "";
}
if (activeDropTeam === (dropId === "dropA" ? "A" : "B")) activeDropTeam = null;
}
function selectTeam(side, name, id) {
const inputId = side === "A" ? "teamAName" : "teamBName";
const dropId = side === "A" ? "dropA" : "dropB";
document.getElementById(inputId).value = name;
selectedTeamIds[side] = id || null;
closeDrop(dropId);
activeDropTeam = null;
validateFetchSection();
}
function lookupTeamId(name, leagueHint) {
const n = normalizeTeamName(name);
const map = leagueHint === "nba" ? NBA_TEAM_MAP : leagueHint === "wnba" || leagueHint === "wnba_pre" ? WNBA_TEAM_MAP : normalizeLeagueKey(leagueHint) === "ncaa" ? NCAA_TEAM_MAP : null;
return map && Object.prototype.hasOwnProperty.call(map, n) ? map[n] : null;
}
async function onTeamInput(side) {
const inputId = side === "A" ? "teamAName" : "teamBName";
const dropId = side === "A" ? "dropA" : "dropB";
const input = document.getElementById(inputId);
const drop = document.getElementById(dropId);
const val = input.value.trim();
const league = document.getElementById("leagueSelect").value;
const normVal = normalizeTeamName(val);
if (normVal !== g_lastFetchedTeams[side]) {
if (g_lastFetchedTeams[side]) {
clearAutoFill(side);
} else {
setStatusText("", "");
setFetchAuditIssues([]);
resetResultsTable();
}
}
selectedTeamIds[side] = null;
validateFetchSection();
/* a search that still runs is stopped at every change of the box, also when the box is emptied */
if (g_teamSearchControllers[side]) g_teamSearchControllers[side].abort();
if (!val) {
closeDrop(dropId);
return;
}
if (!(typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(league) : isEspnAutoFetchLeague(league))) {
closeDrop(dropId);
return;
}
g_teamSearchControllers[side] = new AbortController;
const currentSignal = g_teamSearchControllers[side].signal;
try {
const teams = await fetchLeagueTeamCatalog(league);
if (currentSignal.aborted) return;
if (!input || !input.isConnected || input.value.trim() !== val) {
closeDrop(dropId);
return;
}
const matches = teams.filter(t => normalizeTeamName(t.name).includes(normVal)).slice(0, 20);
if (!matches.length) {
closeDrop(dropId);
return;
}
drop.innerHTML = "";
const group = document.createElement("div");
group.className = "group-label";
group.textContent = league.toUpperCase();
drop.appendChild(group);
matches.forEach(team => {
const div = document.createElement("div");
div.dataset.id = team.id;
div.dataset.name = team.name;
div.innerHTML = highlight(team.name, val);
div.addEventListener("mousedown", () => selectTeam(side, team.name, team.id));
drop.appendChild(div);
});
drop.style.display = "block";
activeDropTeam = side;
validateFetchSection();
} catch (err) {
if (!currentSignal.aborted) {
closeDrop(dropId); /* the names of the search before do not stay open */
console.error("[BB Engine] Autocomplete fetch failed", err);
}
}
}
document.addEventListener("click", e => {
if (!e.target.closest(".autocomplete-wrap")) {
closeDrop("dropA");
closeDrop("dropB");
}
});
document.addEventListener("keydown", e => {
if (!activeDropTeam) return;
const dropId = activeDropTeam === "A" ? "dropA" : "dropB";
const drop = document.getElementById(dropId);
const items = [ ...drop.querySelectorAll("div:not(.group-label)") ];
if (!items.length) return;
const current = drop.querySelector(".active");
const idx = items.indexOf(current);
if (e.key === "ArrowDown") {
e.preventDefault();
if (current) current.classList.remove("active");
items[Math.min(idx + 1, items.length - 1)].classList.add("active");
} else if (e.key === "ArrowUp") {
e.preventDefault();
if (current) current.classList.remove("active");
items[Math.max(idx - 1, 0)].classList.add("active");
} else if (e.key === "Enter") {
if (current) {
e.preventDefault();
current.dispatchEvent(new MouseEvent("mousedown"));
}
} else if (e.key === "Escape") {
closeDrop(dropId);
activeDropTeam = null;
}
});
function makeSectionsCollapsible() {
document.querySelectorAll(".section").forEach(section => {
if (section.dataset.collapsibleReady === "1") return;
const heading = section.querySelector("h3");
if (!heading) return;
section.dataset.collapsibleReady = "1";
const titleHTML = heading.innerHTML;
const body = document.createElement("div");
body.className = "section-body";
const children = [ ...section.childNodes ];
children.forEach(node => {
if (node !== heading) body.appendChild(node);
});
const btn = document.createElement("button");
btn.type = "button";
btn.className = "section-toggle"; btn.setAttribute("aria-expanded", "false");
const titleSpan = document.createElement("span");
titleSpan.className = "toggle-title";
titleSpan.innerHTML = titleHTML;
const iconSpan = document.createElement("span");
iconSpan.className = "toggle-icon";
iconSpan.innerHTML = "&#9662;";
btn.appendChild(titleSpan);
btn.appendChild(iconSpan);
btn.addEventListener("click", ev => {
const ae = document.activeElement;
if (ae && section.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) {
ev.preventDefault();
ev.stopPropagation();
return;
}
section.classList.toggle("collapsed"); btn.setAttribute("aria-expanded", section.classList.contains("collapsed") ? "false" : "true");
});
section.innerHTML = "";
section.appendChild(btn);
section.appendChild(body);
section.classList.add("collapsed");
});
}
function validateTeamId(id, league) {
if (!id) return false;
if (!/^\s*\d+\s*$/.test(String(id))) return false;
const n = Number(id);
if (!Number.isSafeInteger(n)) return false;
if ((typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league).toLowerCase().trim()) === "nba") return n >= 1 && n <= 30;
if ((typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league).toLowerCase().trim()) === "ncaa") return n >= 2;
return n > 0;
}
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
