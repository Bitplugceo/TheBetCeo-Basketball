/* PART of index.html. */
const KBL_API_BASE = "https://api.kbl.or.kr";
/* Design: an empty team list is a bad answer and is not kept. */
const _kblCache = new class extends Map {
set(key, value) {
return key === "kbl:teams" && !(value && value.teams && value.teams.length) ? this : super.set(key, value);
}
};
function kblTruthy(v) {
return v === 1 || v === true || v === "1";
}
function kblYmd(d) {
const x = d instanceof Date ? d : new Date(d);
if (isNaN(x.getTime())) return "";
const y = x.getFullYear();
const m = String(x.getMonth() + 1).padStart(2, "0");
const day = String(x.getDate()).padStart(2, "0");
return y + m + day;
}
function kblGameToIso(g) {
const d = String(g?.gameDate || g?.game_date || "").replace(/\D/g, "");
const tRaw = String(g?.gameStart || g?.game_start || "0000").replace(/\D/g, "");
const t = (tRaw || "0000").padStart(4, "0").slice(0, 4);
if (!/^\d{8}$/.test(d)) return "";
if (!bbRealDay(d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)) || Number(t.slice(0, 2)) > 23 || Number(t.slice(2, 4)) > 59) return "";
return d.slice(0, 4) + "-" + d.slice(4, 6) + "-" + d.slice(6, 8) + "T" + t.slice(0, 2) + ":" + t.slice(2, 4) + ":00+09:00";
}
function kblGameIsPlayed(g) {
if (!g || bbH2HHasInvalidSettlementStatus(g)) return false;
return kblTruthy(g?.isEnded);
}
function kblGameIsLive(g) {
if (!g || bbH2HHasInvalidSettlementStatus(g)) return false;
return kblTruthy(g?.isStarted) && !kblTruthy(g?.isEnded);
}
function kblGameIsUpcoming(g) {
if (!g || bbH2HHasInvalidSettlementStatus(g)) return false;
return !kblTruthy(g?.isStarted) && !kblTruthy(g?.isEnded);
}
function kblTeamDisplayName(g, side, teamMap) {
const isHome = side === "home";
const code = String((isHome ? g?.tcodeH : g?.tcodeA) || "");
const mapped = teamMap && code ? teamMap.get(code) : null;
if (mapped) {
return mapped.nameFullEn || mapped.nameEn || mapped.nameFull || mapped.name || code;
}
return (isHome ? g?.tnameFH || g?.tnameH : g?.tnameFA || g?.tnameA) || code || (isHome ? "Home" : "Away");
}
function bbKblSeasonFromDate(iso) {
const d = new Date(iso || "");
if (isNaN(d.getTime())) return null;
return "KBL" + (d.getUTCMonth() >= 7 ? d.getUTCFullYear() + 1 : d.getUTCFullYear());
}
/* a score of the Korean feed: a whole number of 0 or more, or null */
function kblScore(v) {
return v == null || typeof v === "boolean" || String(v).trim() === "" || !Number.isInteger(Number(v)) || Number(v) < 0 ? null : Number(v);
}
function kblNormalizeGame(raw, teamMap) {
if (!raw) return null;
const gmkey = String(raw.gmkey || raw.gmKey || "");
if (!gmkey) return null;
const homeCode = String(raw.tcodeH || "");
const awayCode = String(raw.tcodeA || "");
const dateIso = kblGameToIso(raw);
const homeName = kblTeamDisplayName(raw, "home", teamMap);
const awayName = kblTeamDisplayName(raw, "away", teamMap);
const hs = kblScore(raw.scoreH);
const as = kblScore(raw.scoreA);
return {
id: gmkey,
gmkey: gmkey,
date: dateIso,
gameDate: String(raw.gameDate || ""),
seasonCategory: String(raw.seasonCategory || ""),
seasonGrade: raw.seasonGrade,
status: bbH2HHasInvalidSettlementStatus(raw) ? "cancelled" : kblGameIsPlayed(raw) ? "result" : kblGameIsLive(raw) ? "playing" : "confirmed",
isStarted: kblTruthy(raw.isStarted),
isEnded: kblTruthy(raw.isEnded),
home: {
code: homeCode,
name: homeName,
score: hs
},
away: {
code: awayCode,
name: awayName,
score: as
},
_raw: raw
};
}
function kblApplyDetailScoreStatus(norm, detail) {
if (!norm || !detail) return norm;
const g = detail.game || {};
const tr = detail.teamrecords || detail.teamRecords || {};
const homeTr = tr.home || {};
const awayTr = tr.away || {};
const total = side => kblScore(side.score);
if (norm.home.score == null) norm.home.score = total(homeTr);
if (norm.away.score == null) norm.away.score = total(awayTr);
const sideQs = trSide => {
const out = {};
[ "1", "2", "3", "4" ].forEach(k => {
const v = trSide["scoreq" + k];
const n = kblScore(v);
if (n !== null) out["q" + k] = n;
});
let _otGap = false; /* an overtime after one that is missing is not known either */
(Array.isArray(trSide.scoreeq) ? trSide.scoreeq : []).forEach((v, i) => {
const n = v == null || String(v).trim() === "" ? NaN : Number(v);
if (kblScore(v) === null) _otGap = true; else if (!_otGap) out["ot" + (i + 1)] = n;
});
return Object.keys(out).length ? out : null;
};
const _hq = sideQs(homeTr), _aq = sideQs(awayTr);
if (_hq) norm.home.quarters = { ...norm.home.quarters, ..._hq };
if (_aq) norm.away.quarters = { ...norm.away.quarters, ..._aq };
const _full = q => !!q && [ 1, 2, 3, 4 ].every(k => Number.isFinite(q["q" + k])), _over = kblTruthy(g.isEnded ?? norm.isEnded);
if (norm.home.score == null && _hq && (_over ? _full(norm.home.quarters) : Number.isFinite(_hq.q1))) norm.home.score = Object.values(norm.home.quarters).reduce((a, b) => a + b, 0);
if (norm.away.score == null && _aq && (_over ? _full(norm.away.quarters) : Number.isFinite(_aq.q1))) norm.away.score = Object.values(norm.away.quarters).reduce((a, b) => a + b, 0);
if (g.isStarted != null) norm.isStarted = kblTruthy(g.isStarted);
if (g.isEnded != null) norm.isEnded = kblTruthy(g.isEnded);
if (bbH2HHasInvalidSettlementStatus(g) || norm.status === "cancelled") norm.status = "cancelled"; else norm.status = norm.isEnded ? "result" : norm.isStarted ? "playing" : "confirmed";
norm.liveClock = detail.__bbLiveClock || norm.liveClock || null;
return norm;
}
function kblGameToEspnCompetition(g) {
if (!g) return null;
const home = g.home || {};
const away = g.away || {};
const _hsRaw = home.score, _asRaw = away.score;
const _hsN = _hsRaw == null || typeof _hsRaw === "boolean" || String(_hsRaw).trim() === "" || !Number.isFinite(Number(_hsRaw)) || Number(_hsRaw) < 0 ? NaN : Number(_hsRaw);
const _asN = _asRaw == null || typeof _asRaw === "boolean" || String(_asRaw).trim() === "" || !Number.isFinite(Number(_asRaw)) || Number(_asRaw) < 0 ? NaN : Number(_asRaw);
const played = (kblGameIsPlayed(g) || String(g.status || "").toLowerCase() === "result") && Number.isFinite(_hsN) && Number.isFinite(_asN);
const live = !played && (kblGameIsLive(g) || String(g.status || "").toLowerCase() === "playing");
const over = !played && !live && kblTruthy(g.isEnded) && !bbH2HHasInvalidSettlementStatus(g);
const _lc = live && g.liveClock ? g.liveClock : null;
const _lcText = _lc && bbStrictFinite(_lc.m) && bbStrictFinite(_lc.s) && Number(_lc.m) >= 0 && Number(_lc.s) >= 0 && Number(_lc.s) < 60 ? Math.floor(_lc.m) + ":" + String(Math.floor(_lc.s)).padStart(2, "0") : "";
const quarter = live ? bbLiveQuarter(home, away) : 0;
const clock = live ? bbLiveFeedClock(_lcText, quarter) : _lcText;
const homeLs = euroleagueQuartersToLinescores(home).slice(0, quarter || 9);
const awayLs = euroleagueQuartersToLinescores(away).slice(0, quarter || 9);
return {
id: String(g.id || g.gmkey || ""),
status: {
displayClock: clock,
period: played ? 4 : quarter,
type: {
completed: !!played,
state: played || over ? "post" : live ? "in" : "pre",
name: played ? "STATUS_FINAL" : over ? "STATUS_END_NO_SCORE" : live ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
description: played ? "Final" : over ? "Ended, score not available yet" : live ? "In Progress" : "Scheduled",
shortDetail: played ? "FINAL" : over ? "Ended, no score yet" : live ? clock : "Sched"
}
},
competitors: [ {
homeAway: "home",
id: String(home.code || ""),
score: Number.isFinite(_hsN) ? String(_hsN) : "",
team: {
id: String(home.code || ""),
displayName: home.name || "Home",
shortDisplayName: home.name || ""
},
linescores: homeLs
}, {
homeAway: "away",
id: String(away.code || ""),
score: Number.isFinite(_asN) ? String(_asN) : "",
team: {
id: String(away.code || ""),
displayName: away.name || "Away",
shortDisplayName: away.name || ""
},
linescores: awayLs
} ]
};
}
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
/* LOCKED INPUT fetchKblMatchDetail: owner order, do not change. */
async function fetchKblMatchDetail(gmkey, opts) {
const id = String(gmkey || "");
if (!id) return null;
const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 60 * 1e3;
const cacheKey = "kbl:detail:" + id;
if (_kblCache.has(cacheKey)) {
const hit = _kblCache.get(cacheKey);
if (hit && Date.now() - (hit.ts || 0) < maxAgeMs) return hit.detail || null;
}
try {
const data = await kblProxyGet("/match/" + encodeURIComponent(id), 2e4);
try {
const _g = data && data.game || {};
if (kblTruthy(_g.isStarted) && !kblTruthy(_g.isEnded)) {
const tc = await kblProxyGet("/match/" + encodeURIComponent(id) + "/text-cast", 8e3);
const rows = Array.isArray(tc) ? tc : Array.isArray(tc && tc.data) ? tc.data : [];
let last = null;
rows.forEach(r => {
if (r && bbStrictFinite(r.m) && bbStrictFinite(r.s) && (!last || Number(r.n) >= Number(last.n))) last = r;
});
if (last && data && typeof data === "object") data.__bbLiveClock = {
m: Number(last.m),
s: Number(last.s),
n: Number(last.n)
};
}
} catch (_tcErr) {
logDebug("fetchKblMatchDetail text-cast failed", {
gmkey: id,
error: String(_tcErr && _tcErr.message || _tcErr)
});
}
if (data && (data.game || data.teamrecords || data.teamRecords)) _kblCache.set(cacheKey, {
ts: Date.now(),
detail: data
});
return data;
} catch (e) {
logDebug("fetchKblMatchDetail failed", {
gmkey: id,
error: String(e && e.message || e)
});
return null;
}
}
/* END LOCKED INPUT */
