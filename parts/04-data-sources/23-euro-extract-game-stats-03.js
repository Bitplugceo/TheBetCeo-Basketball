/* PART of index.html. */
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
