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
