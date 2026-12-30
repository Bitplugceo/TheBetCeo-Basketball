/* PART of index.html. */
function normalizeApiLiveEuroGame(g) {
const scoreOf = t => typeof t?.score !== "boolean" && t?.score != null && String(t.score).trim() !== "" ? t.score : t?.standingsScore;
if (!g || typeof g !== "object" || Array.isArray(g) || !(g.id || g.identifier || g.gameCode != null || g.code != null) && !(g.local || g.home) && !(g.road || g.away)) return null;
/* overtime comes in its own part: {"1": 10} */
const withOvertime = side => {
const q = side && (side.quarters || side.partials), x = side && side.extraPeriods;
if (!q || !x || typeof x !== "object") return q;
const out = { ...q };
Object.keys(x).forEach(k => {
const n = bbPeriodPoints(x[k]);
if (/^[1-9]$/.test(k) && Number.isFinite(n)) out["ot" + k] = n;
});
return out;
};
const gameStatus = String(g.gameStatus || "").toLowerCase();
const played = typeof g.played === "boolean" ? g.played : gameStatus === "result";
return {
id: g.id,
identifier: g.identifier,
code: g.gameCode != null ? g.gameCode : g.code,
played: typeof g.played === "boolean" ? g.played : undefined,
status: played ? "result" : gameStatus === "result" ? "confirmed" : String(g.gameStatus || "confirmed").toLowerCase(),
date: g.utcDate || g.date,
minute: g.minute ?? null,
remainingTime: g.remainingTime ?? null,
home: g.local ? {
code: g.local?.club?.code || g.local?.code,
name: g.local?.club?.name || g.local?.name,
abbreviatedName: g.local?.club?.abbreviatedName || g.local?.abbreviatedName,
quarters: withOvertime(g.local),
score: scoreOf(g.local)
} : g.home,
away: g.road ? {
code: g.road?.club?.code || g.road?.code,
name: g.road?.club?.name || g.road?.name,
abbreviatedName: g.road?.club?.abbreviatedName || g.road?.abbreviatedName,
quarters: withOvertime(g.road),
score: scoreOf(g.road)
} : g.away
};
}
/* LOCKED INPUT fetchApiLiveEuroSeasonGames: owner order, do not change. */
async function fetchApiLiveEuroSeasonGames(seasonCode, competition) {
const code = String(seasonCode || "");
const comp = String(competition || code && code.charAt(0) || "E").toUpperCase();
if (!code) return [];
const url = "https://api-live.euroleague.net/v2/competitions/" + encodeURIComponent(comp) + "/seasons/" + encodeURIComponent(code) + "/games";
try {
const data = await proxyFetch(url, 45e3);
const games = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
return games.map(normalizeApiLiveEuroGame).filter(Boolean);
} catch (e) {
logDebug("fetchApiLiveEuroSeasonGames failed", e);
return [];
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroStatNumber: owner order, do not change. */
function bbEuroStatNumber(value) {
if (value && typeof value === "object") value = value.value ?? value.displayValue ?? value.total ?? value.amount ?? value.statValue ?? null;
if (value == null || value === "") return NaN;
const s = String(value).replace(/,/g, "").trim();
return /^\d+(?:\.\d+)?$/.test(s) ? Number(s) : NaN;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroFlattenStats: owner order, do not change. */
function bbEuroFlattenStats(source) {
const out = {};
const walk = (v, depth) => {
if (!v || typeof v !== "object" || depth > 9) return;
if (Array.isArray(v)) {
v.forEach(item => {
if (!item || typeof item !== "object") return;
const key = item.statName || item.name || item.label || item.abbreviation || item.key || item.type;
const val = item.value ?? item.displayValue ?? item.total ?? item.amount ?? item.statValue;
if (key && val != null) out[String(key)] = val;
walk(item, depth + 1);
});
return;
}
Object.keys(v).forEach(k => {
const val = v[k];
if (val == null) return;
if (typeof val !== "object") out[k] = val; else if (val.value != null || val.displayValue != null || val.total != null || val.amount != null || val.statValue != null) out[k] = val.value ?? val.displayValue ?? val.total ?? val.amount ?? val.statValue; else walk(val, depth + 1);
});
};
walk(source, 0);
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroLeagueStatsMap: owner order, do not change. */
function bbEuroLeagueStatsMap(side) {
/* total goes first; what it does not have comes from the next one, and an empty value never covers a good one */
const norm = v => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const sources = side ? [ side.total, side.teamStats, side.stats, side.team ].filter(x => x && typeof x === "object" && Object.keys(x).length) : [];
const flat = {};
if (!sources.length) Object.assign(flat, bbEuroFlattenStats(side || {}));
for (const src of [ ...sources ].reverse()) for (const [ k, v ] of Object.entries(bbEuroFlattenStats(src))) {
const same = Object.keys(flat).filter(x => norm(x) === norm(k));
if (same.length && !Number.isFinite(bbEuroStatNumber(v))) continue;
same.forEach(x => delete flat[x]);
flat[k] = v;
}
const get = aliases => {
const keys = Object.keys(flat);
for (const a of aliases) {
const target = norm(a);
for (const key of keys) {
if (norm(key) !== target) continue;
const n = bbEuroStatNumber(flat[key]);
if (Number.isFinite(n)) return n;
}
}
return NaN;
};
const twoM = get([ "fieldGoalsMade2", "twoPointsMade", "twoPointFieldGoalsMade", "2PM", "2P Made" ]);
const twoA = get([ "fieldGoalsAttempted2", "twoPointsAttempted", "twoPointFieldGoalsAttempted", "2PA", "2P Attempted" ]);
const threeM = get([ "fieldGoalsMade3", "threePointersMade", "threePointFieldGoalsMade", "3PM", "3P Made" ]);
const threeA = get([ "fieldGoalsAttempted3", "threePointersAttempted", "threePointFieldGoalsAttempted", "3PA", "3P Attempted" ]);
const directFgm = get([ "fieldGoalsMadeTotal", "fieldGoalsMade", "fgm", "FGM" ]);
const directFga = get([ "fieldGoalsAttemptedTotal", "fieldGoalsAttempted", "fga", "FGA" ]);
const fgm = Number.isFinite(directFgm) ? directFgm : Number.isFinite(twoM) && Number.isFinite(threeM) ? twoM + threeM : NaN;
const fga = Number.isFinite(directFga) ? directFga : Number.isFinite(twoA) && Number.isFinite(threeA) ? twoA + threeA : NaN;
const ftm = get([ "freeThrowsMade", "freeThrowMade", "ftm", "FTM" ]);
const fta = get([ "freeThrowsAttempted", "freeThrowAttempted", "fta", "FTA" ]);
const oreb = get([ "offensiveRebounds", "offensiveRebound", "reboundsOffensive", "oreb", "OR" ]);
const dreb = get([ "defensiveRebounds", "defensiveRebound", "reboundsDefensive", "dreb", "DR" ]);
const tov = get([ "turnovers", "turnover", "totalTurnovers", "tov", "TO" ]);
const out = Object.assign({}, flat);
if (fgm > fga) ; else if (Number.isFinite(fgm) && Number.isFinite(fga)) out["fieldGoalsMade-fieldGoalsAttempted"] = fgm + "-" + fga; else {
if (Number.isFinite(fgm)) out.fieldGoalsMade = fgm;
if (Number.isFinite(fga)) out.fieldGoalsAttempted = fga;
}
if (threeM > threeA) ; else if (Number.isFinite(threeM) && Number.isFinite(threeA)) out["threePointFieldGoalsMade-threePointFieldGoalsAttempted"] = threeM + "-" + threeA; else {
if (Number.isFinite(threeM)) out.threePointFieldGoalsMade = threeM;
if (Number.isFinite(threeA)) out.threePointFieldGoalsAttempted = threeA;
}
if (ftm > fta) ; else if (Number.isFinite(ftm) && Number.isFinite(fta)) out["freeThrowsMade-freeThrowsAttempted"] = ftm + "-" + fta; else {
if (Number.isFinite(ftm)) out.freeThrowsMade = ftm;
if (Number.isFinite(fta)) out.freeThrowsAttempted = fta;
}
if (Number.isFinite(oreb)) out.offensiveRebounds = oreb;
if (Number.isFinite(dreb)) out.defensiveRebounds = dreb;
if (Number.isFinite(tov)) out.totalTurnovers = tov;
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroSideCode: owner order, do not change. */
function bbEuroSideCode(side) {
if (!side || typeof side !== "object") return "";
const nodes = typeof _euroSideIdentityNodes === "function" ? _euroSideIdentityNodes(side) : [ side ];
const raw = nodes.map(node => node && [ node.code, node.teamCode, node.clubCode, node.tlaCode, node.abbreviation, node.shortCode ].find(v => (typeof v === "string" || typeof v === "number") && String(v).trim() !== "")).find(v => v != null);
return raw == null ? "" : String(raw).trim().toUpperCase();
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroSideName: owner order, do not change. */
function bbEuroSideName(side) {
if (!side || typeof side !== "object") return "";
const nodes = typeof _euroSideIdentityNodes === "function" ? _euroSideIdentityNodes(side) : [ side ];
const fields = [ "name", "fullName", "displayName", "clubName", "clubPermanentName", "clubPermanentAlias", "editorialName", "shortName", "abbreviatedName", "sponsor" ];
for (const field of fields) for (const node of nodes) if (node && node[field] != null && String(node[field]).trim()) return String(node[field]).trim();
return "";
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroExtractGameStats: owner order, do not change. */
function bbEuroExtractGameStats(payload, game) {
if (!payload || !game) return {
ok: false,
reason: "EuroLeague game boxscore payload or fixture missing."
};
/* Design: the second source sends a list of two teams, the home team first, each with its totals in totr. */
const two = Array.isArray(payload.Stats) && payload.Stats.length === 2 && payload.Stats.every(x => x && typeof x === "object") ? payload.Stats : null;
const some = (...a) => a.find(x => x && typeof x === "object" && Object.keys(x).length) || null;
let local = some(payload.local, payload.Local, payload.home) || two && { name: two[0].Team, total: two[0].totr } || null;
let road = some(payload.road, payload.Road, payload.away) || two && { name: two[1].Team, total: two[1].totr } || null;
if ((!local || !road) && payload.Stats) {
const stats = payload.Stats;
const totals = stats.totr || stats.TeamTotals || stats.teamTotals || [];
const players = Array.isArray(stats.PlayersStats) ? stats.PlayersStats : [];
const codes = Array.from(new Set(players.map(x => String(x && (x.TeamCode || x.Team || x.teamCode) || "").toUpperCase()).filter(Boolean)));
if (Array.isArray(totals) && totals.length >= 2 && codes.length >= 2) {
const rows = totals.map((x, i) => Object.assign({
teamCode: codes[i] || ""
}, x || {}));
const expectedHomeLegacy = typeof bbEuroGameSideCode === "function" ? bbEuroGameSideCode(game.home || game.local) : String(game.home?.code || "").toUpperCase();
const expectedAwayLegacy = typeof bbEuroGameSideCode === "function" ? bbEuroGameSideCode(game.away || game.road) : String(game.away?.code || "").toUpperCase();
local = rows.find(x => String(x.teamCode).toUpperCase() === expectedHomeLegacy) || null;
road = rows.find(x => String(x.teamCode).toUpperCase() === expectedAwayLegacy) || null;
}
}
if (!local || !road) return {
ok: false,
reason: "EuroLeague boxscore did not contain distinct local/home and road/away team totals."
};
const gameHome = game.home || game.local, gameAway = game.away || game.road;
const expectedHome = typeof bbEuroGameSideCode === "function" ? bbEuroGameSideCode(gameHome) : String(gameHome?.code || "").toUpperCase();
const expectedAway = typeof bbEuroGameSideCode === "function" ? bbEuroGameSideCode(gameAway) : String(gameAway?.code || "").toUpperCase();
const localCode = bbEuroSideCode(local), roadCode = bbEuroSideCode(road);
const localName = bbEuroSideName(local), roadName = bbEuroSideName(road);
const nameMatch = (a, b) => !!(a && b && (_euroNormName(a) === _euroNormName(b) || bbStrictTeamNameMatch(a, b) || typeof bbEuroAliasMatch === "function" && bbEuroAliasMatch(a, b)));
const homeName = bbEuroSideName(gameHome);
const awayName = bbEuroSideName(gameAway);
const identityHome = localCode && expectedHome ? localCode === expectedHome : nameMatch(localName, homeName);
const identityAway = roadCode && expectedAway ? roadCode === expectedAway : nameMatch(roadName, awayName);
if (!identityHome || !identityAway || localCode && roadCode && localCode === roadCode) return {
ok: false,
reason: "EuroLeague boxscore home/away club identity did not match the source fixture."
};
const mapHome = bbEuroLeagueStatsMap(local), mapAway = bbEuroLeagueStatsMap(road);
if (!mapHome["fieldGoalsMade-fieldGoalsAttempted"] || !mapAway["fieldGoalsMade-fieldGoalsAttempted"]) return {
ok: false,
reason: "EuroLeague boxscore names the teams but has no shooting numbers."
};
return {
ok: true,
home: mapHome,
away: mapAway,
homeCode: expectedHome,
awayCode: expectedAway,
payload: payload
};
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroOvertimeStatus: owner order, do not change. */
function bbEuroOvertimeStatus(game, payload) {
const signals = [];
[ game, payload ].forEach(obj => {
if (!obj || typeof obj !== "object") return;
[ "hasOvertime", "isOvertime", "overtime", "wentToOvertime" ].forEach(k => {
const v = obj[k];
if (typeof v === "boolean") signals.push(v); else if (typeof v === "string" && /^(true|false)$/i.test(v.trim())) signals.push(/^true$/i.test(v.trim()));
});
[ "overtimePeriods", "overtimeCount", "otPeriods", "overtimePeriodCount" ].forEach(k => {
const v = obj[k];
if (v == null || String(v).trim() === "") return;
const n = Number(v);
if (Number.isInteger(n) && n >= 0) signals.push(n > 0);
});
});
const sides = euroleagueGameSides(game);
const hp = bbQxPeriods(sides.home), ap = bbQxPeriods(sides.away), hs = bbPeriodPoints(sides.home && sides.home.score), as = bbPeriodPoints(sides.away && sides.away.score);
const sumOf = a => a.reduce((x, y) => x + y, 0);
const rows = payload && (payload.ByQuarter || payload.byQuarter || payload.EndOfQuarter || payload.endOfQuarter), periods = Array.isArray(rows) ? rows : rows && typeof rows === "object" ? Object.values(rows) : [];
const arrayOt = !!(hp && hp.length > 4 || ap && ap.length > 4 || periods.length > 4);
if (arrayOt && signals.includes(false)) return null;
if (hp && ap && (hp.length > 4 || ap.length > 4) && (sumOf(hp.slice(4)) + sumOf(ap.slice(4)) <= 0 || !Number.isFinite(hs) || !Number.isFinite(as) || Math.abs(sumOf(hp) - hs) > .01 || Math.abs(sumOf(ap) - as) > .01)) return signals.includes(true) ? true : null;
if (arrayOt) return true;
if (signals.includes(true) && signals.includes(false)) return null;
if (signals.includes(true)) return true;
if (signals.includes(false)) return false;
if (hp && ap && hp.length === 4 && ap.length === 4 && hs > 0 && as > 0 && Math.abs(hp.reduce((a, b) => a + b, 0) - hs) < .01 && Math.abs(ap.reduce((a, b) => a + b, 0) - as) < .01) return false;
return null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroBoxscoreCacheKey: owner order, do not change. */
function bbEuroBoxscoreCacheKey(game, competition) {
const season = String(game && (game.__bbSeasonCode || game.seasonCode || game.season?.code || String(game.identifier || "").split("_")[0]) || "").trim().toUpperCase();
const gameCode = String(game && [ game.gameCode, game.code, String(game.identifier || "").split("_")[1] ].find(v => v != null && String(v).trim() !== "") || "").trim();
const comp = String(competition || season.charAt(0) || "E").trim().toUpperCase();
return season && gameCode ? comp + "|" + season + "|" + gameCode : "";
}
/* END LOCKED INPUT */
const BB_EURO_BOXSCORE_CACHE_KEY = "BB_EURO_BOXSCORE_CACHE_V1";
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
