/* PART of index.html. */
/* LOCKED INPUT euroleagueGamesUrl: owner order, do not change. */
function euroleagueGamesUrl(seasonCode, competition) {
const code = String(seasonCode || "");
const comp = String(competition || code && code.charAt(0) || "E").toUpperCase();
return EUROLEAGUE_FEEDS_BASE + "/competitions/" + encodeURIComponent(comp) + "/seasons/" + encodeURIComponent(code) + "/games?limit=500";
}
/* END LOCKED INPUT */
/* LOCKED INPUT euroleagueClubsUrl: owner order, do not change. */
function euroleagueClubsUrl(seasonCode, competition) {
const code = String(seasonCode || "");
const comp = String(competition || code && code.charAt(0) || "E").toUpperCase();
return EUROLEAGUE_FEEDS_BASE + "/competitions/" + encodeURIComponent(comp) + "/seasons/" + encodeURIComponent(code) + "/clubs";
}
/* END LOCKED INPUT */
function bbH2HHasInvalidSettlementStatus(g) {
const s = g && g.status, words = v => v && typeof v === "object" ? [ typeof v.type === "object" && v.type ? [ v.type.name, v.type.description ].join(" ") : v.type, v.name, v.description, v.shortName ].join(" ") : v == null ? "" : v;
const rawStatus = g ? [ s, g.statusText, g.gameStatus, g.gameState ].map(words).join(" ") : "";
const status = String(rawStatus).trim().toLowerCase().replace(/[ _-]+/g, " ");
return /\b(abandoned|void|invalid|no contest|postponed|cancelled|canceled|suspended|forfeit|walkover)\b/.test(status);
}
/* LOCKED INPUT euroleagueGameSides: owner order, do not change. */
function euroleagueGameSides(g) {
if (!g || typeof g !== "object") return {
home: null,
away: null
};
const home = g.home || g.local || null;
const away = g.away || g.road || null;
return {
home: home && typeof home === "object" ? home : null,
away: away && typeof away === "object" ? away : null
};
}
/* END LOCKED INPUT */
/* the status of a EuroLeague game as one plain word: spaces, lines and capitals do not count */
function euroleagueStatus(g) {
const s = g && g.status, v = s && typeof s === "object" ? s.type || s.name || s.description || "" : s;
return String(v || "").toLowerCase().replace(/[\s_-]+/g, " ").trim();
}
/* LOCKED INPUT euroleagueGameIsPlayed: owner order, do not change. */
function euroleagueGameIsPlayed(g) {
if (!g || bbH2HHasInvalidSettlementStatus(g)) return false;
if (typeof g.played === "boolean") return g.played;
const st = euroleagueStatus(g);
if (st === "result" || st === "played" || st === "closed" || st === "final") return true;
if (st === "confirmed" || st === "scheduled" || st === "fixture") return false;
if (st === "playing" || st === "live" || st === "inprogress" || st === "in progress" || st === "in play" || st === "running" || st === "active" || st === "postponed" || st === "cancelled" || st === "canceled" || st === "suspended") return false;
const sides = euroleagueGameSides(g);
const hs = Number(sides.home?.score);
const as = Number(sides.away?.score);
return Number.isFinite(hs) && Number.isFinite(as) && hs > 0 && as > 0;
}
/* END LOCKED INPUT */
/* LOCKED INPUT euroleagueGameIsUpcoming: owner order, do not change. */
function euroleagueGameIsUpcoming(g) {
const st = euroleagueStatus(g);
if (st === "result" || st === "played" || st === "closed" || st === "final") return false;
if (euroleagueGameIsPlayed(g)) return false;
return st === "confirmed" || st === "scheduled" || st === "fixture" || !st;
}
/* END LOCKED INPUT */
/* LOCKED INPUT euroleagueGameIsLive: owner order, do not change. */
function euroleagueGameIsLive(g) {
if (!g || euroleagueGameIsPlayed(g)) return false;
const st = euroleagueStatus(g);
if ([ "playing", "live", "inprogress", "in progress", "in play", "running", "active" ].includes(st)) return true;
if (st === "confirmed" || st === "scheduled" || st === "fixture" || !st) {
const sides = euroleagueGameSides(g);
const hs = Number(sides.home?.score);
const as = Number(sides.away?.score);
if (Number.isFinite(hs) && hs > 0 || Number.isFinite(as) && as > 0) return true;
}
return false;
}
/* END LOCKED INPUT */
/* LOCKED INPUT euroleagueDisplayClock: owner order, do not change. */
function euroleagueDisplayClock(g) {
const rem = g?.remainingTime != null ? String(g.remainingTime).trim() : "";
if (rem) return rem;
const min = g?.minute != null ? String(g.minute).trim() : "";
return min || "";
}
/* END LOCKED INPUT */
function bbSideOtPoints(side) {
const q = side && (side.quarters || side.partials) || null;
if (!q) return 0;
const n = v => v == null || String(v).trim() === "" ? NaN : Number(v);
let t = 0;
[ [ "ot1", "partials5" ], [ "ot2", "partials6" ], [ "ot3", "partials7" ], [ "ot4", "partials8" ] ].forEach(k => {
const v = n(q[k[0]] ?? q[k[1]]);
if (Number.isFinite(v) && v > 0) t += v;
});
return t;
}
window.__bbRegFallbackCount = window.__bbRegFallbackCount || 0;
window.__bbRegImplausibleCount = window.__bbRegImplausibleCount || 0;
