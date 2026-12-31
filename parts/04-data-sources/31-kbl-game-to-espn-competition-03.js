/* PART of index.html. */
async function kblProxyGet(pathAndQuery, timeoutMs) {
const url = KBL_API_BASE.replace(/\/+$/, "") + (String(pathAndQuery || "").startsWith("/") ? pathAndQuery : "/" + pathAndQuery);
return proxyFetch(url, timeoutMs || 2e4);
}
/* LOCKED INPUT fetchKblTeams: owner order, do not change. */
async function fetchKblTeams() {
const cacheKey = "kbl:teams";
if (_kblCache.has(cacheKey)) {
const hit = _kblCache.get(cacheKey);
if (hit && Date.now() - (hit.ts || 0) < 6 * 60 * 60 * 1e3) return hit.teams || [];
}
try {
const data = await kblProxyGet("/common/teamList", 2e4);
const rows = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
const teams = rows.map(t => {
const code = String(t?.teamCode || t?.tcode || t?.code || ""); /* an empty row is left out, the others stay */
if (!code) return null;
const nameEn = String(t.teamNameFullEn || t.teamNameEn || "").trim();
const nameKo = String(t.teamNameFull || t.teamName || "").trim();
return {
code: code,
name: nameEn || nameKo || code,
nameEn: String(t.teamNameEn || "").trim(),
nameFullEn: String(t.teamNameFullEn || "").trim(),
nameFull: nameKo,
nameKo: String(t.teamName || "").trim()
};
}).filter(Boolean);
if (teams.length) _kblCache.set(cacheKey, {
ts: Date.now(),
teams: teams
});
return teams;
} catch (e) {
logDebug("fetchKblTeams failed", e);
return [];
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT fetchKblTeamMap: owner order, do not change. */
async function fetchKblTeamMap() {
const teams = await fetchKblTeams();
const map = new Map;
(teams || []).forEach(t => {
if (t?.code) map.set(String(t.code), t);
});
return map;
}
/* END LOCKED INPUT */
/* LOCKED INPUT fetchKblMatchList: owner order, do not change. */
async function fetchKblMatchList(fromDate, toDate, tcodeList, opts) {
const from = String(fromDate || "").replace(/\D/g, "");
const to = String(toDate || "").replace(/\D/g, "");
const tcode = tcodeList == null || tcodeList === "" ? "all" : String(tcodeList);
const grade = opts && opts.seasonGrade != null ? opts.seasonGrade : 1;
const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 15 * 60 * 1e3;
const cacheKey = "kbl:list:" + from + ":" + to + ":" + tcode + ":" + grade;
if (_kblCache.has(cacheKey)) {
const hit = _kblCache.get(cacheKey);
if (hit && Date.now() - (hit.ts || 0) < maxAgeMs) return hit.games || [];
}
const qs = "/match/list?fromDate=" + encodeURIComponent(from) + "&toDate=" + encodeURIComponent(to) + "&tcodeList=" + encodeURIComponent(tcode) + "&seasonGrade=" + encodeURIComponent(String(grade));
const data = await kblProxyGet(qs, 45e3);
const rows = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
if (rows.length) _kblCache.set(cacheKey, { /* nothing is not remembered, it is asked again */
ts: Date.now(),
games: rows
});
return rows;
}
/* END LOCKED INPUT */
/* LOCKED INPUT fetchKblTodayList: owner order, do not change. */
async function fetchKblTodayList(opts) {
const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 1e4;
const cacheKey = "kbl:today";
if (_kblCache.has(cacheKey)) {
const hit = _kblCache.get(cacheKey);
if (hit && Date.now() - (hit.ts || 0) < maxAgeMs) return hit.games || [];
}
const data = await kblProxyGet("/match/list/today", 15e3);
const rows = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
if (rows.length) _kblCache.set(cacheKey, { /* nothing is not remembered, it is asked again */
ts: Date.now(),
games: rows
});
return rows;
}
/* END LOCKED INPUT */
