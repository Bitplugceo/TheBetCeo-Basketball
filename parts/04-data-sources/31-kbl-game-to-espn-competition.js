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
