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
function bbRegCore(side, full, eventOvertime) {
const F = Number(full);
const q = side && (side.quarters || side.partials) || null;
if (!q) {
window.__bbRegFallbackCount++;
return {
v: NaN,
ok: false,
reason: "missing_regulation_periods"
};
}
const n = v => v == null || String(v).trim() === "" ? NaN : Number(v);
const periods = Number(side && side.regPeriods) === 2 ? 2 : 4;
const v = periods === 2 ? [ n(q.q1 ?? q.partials1), n(q.q2 ?? q.partials2) ] : [ n(q.q1 ?? q.partials1), n(q.q2 ?? q.partials2), n(q.q3 ?? q.partials3), n(q.q4 ?? q.partials4) ];
if (!v.every(x => Number.isInteger(x) && x >= 0)) {
window.__bbRegFallbackCount++;
return {
v: NaN,
ok: false,
reason: "incomplete_regulation_periods"
};
}
const r = v.reduce((a, b) => a + b, 0);
if (!(r > 0) || !Number.isInteger(F) || !(F > 0)) {
window.__bbRegFallbackCount++;
return {
v: NaN,
ok: false,
reason: "missing_or_invalid_final_score"
};
}
const gap = F - r;
if (gap < 0) {
window.__bbRegImplausibleCount++;
return {
v: NaN,
ok: false,
reason: "regulation_periods_exceed_final"
};
}
const otValues = [];
let hole = false, torn = false;
for (let i = 1; i <= 8 - periods; i++) {
const raw = q["ot" + i] ?? q["extraPeriod" + i] ?? q["partials" + (periods + i)];
if (raw == null || String(raw).trim() === "") { hole = true; continue; }
if (hole) torn = true;
const value = n(raw);
if (!Number.isInteger(value) || value < 0) {
window.__bbRegImplausibleCount++;
return {
v: NaN,
ok: false,
reason: "invalid_overtime_period"
};
}
otValues.push(value);
}
if (torn || otValues.length && Math.abs(otValues.reduce((a, b) => a + b, 0) - gap) >= .5) {
window.__bbRegImplausibleCount++;
return {
v: NaN,
ok: false,
reason: "overtime_periods_do_not_reconcile"
};
}
const explicitOT = eventOvertime === true || side && side.overtime === true;
if (gap > 0 && !otValues.length && (!explicitOT || gap > 60)) {
window.__bbRegImplausibleCount++;
return {
v: NaN,
ok: false,
reason: "unexplained_score_gap_without_verified_overtime"
};
}
return {
v: r,
ok: true,
overtime: gap > 0 || explicitOT,
reason: "verified_regulation_periods"
};
}
function bbH2HRegScore(side, full, eventOvertime) {
const r = bbRegCore(side, full, eventOvertime);
return r.ok ? {
v: r.v,
verified: true,
overtime: r.overtime === true
} : {
v: NaN,
verified: false,
conflict: true,
reason: r.reason || "unverified_regulation_score"
};
}
/* the points of one period: a whole number, never below zero; anything else says nothing */
function bbPeriodPoints(v) { const n = typeof v === "number" || typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isSafeInteger(n) && n >= 0 ? n : NaN; }
function bbQuarterH1(side) {
const q = side && (side.quarters || side.partials) || null;
if (!q) return null;
const n = bbPeriodPoints;
if (q.q1 != null && q.partials1 != null && n(q.q1) !== n(q.partials1) || q.q2 != null && q.partials2 != null && n(q.q2) !== n(q.partials2)) return null;
const a = n(q.q1 ?? q.partials1), b = n(q.q2 ?? q.partials2);
if (side.regPeriods === 2) return Number.isFinite(a) && a > 0 ? a : null;
return Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0 && a + b > 0 ? a + b : null;
}
/* LOCKED INPUT euroleagueQuartersToLinescores: owner order, do not change. */
function euroleagueQuartersToLinescores(side) {
const q = side && (side.quarters || side.partials) || {};
const vals = [ q.q1 ?? q.partials1, q.q2 ?? q.partials2, q.q3 ?? q.partials3, q.q4 ?? q.partials4 ];
const out = [];
for (let i = 0; i < vals.length; i++) {
const n = bbPeriodPoints(vals[i]), twin = q["partials" + (i + 1)];
if (q["q" + (i + 1)] != null && twin != null && bbPeriodPoints(twin) !== n) break;
if (!Number.isFinite(n)) break;
out.push({
value: n
});
}
if (out.length === 4) for (let i = 1; i <= 5; i++) {
const ot = q["ot" + i] ?? q["extraPeriod" + i];
if (ot == null) break;
const n = bbPeriodPoints(ot);
if (!Number.isFinite(n)) break;
out.push({
value: n
});
}
return out;
}
/* END LOCKED INPUT */
/* Design: The European and Korean feeds send a number for quarters that are not played yet. The quarter in play is the last one with points, never the
   number of entries: a quarter is over when a later one has points. A clock at zero or a half-time word proves nothing before both quarters have points. */
function bbLiveQuarter(home, away) {
let last = 1;
[ home, away ].forEach(s => euroleagueQuartersToLinescores(s).forEach((x, i) => {
if (Number(x.value) > 0 && i + 1 > last) last = i + 1;
}));
return last;
}
function bbLiveFeedClock(clock, quarter) {
const t = String(clock || "").trim();
if (/^0*(?:[:.]0*)*$/.test(t)) return "";
return quarter !== 2 && /\bHT\b|HALF|END|BREAK|INTERMISSION/i.test(t) ? "" : t;
}
/* Design: a status word nobody knows is a final only when all four quarters have points and the game began long enough ago. */
function bbFeedGameOver(g, home, away) {
if (g.played === true || /^(result|played|closed|final)$/.test(String(g.status || "").toLowerCase())) return true;
const start = Date.parse(String(g.date || g.utcDate || "")), full = [ home, away ].every(s => {
const q = euroleagueQuartersToLinescores(s);
return q.length >= 4 && q.slice(0, 4).every(x => x.value > 0);
});
return full && Number.isFinite(start) && Date.now() - start >= 100 * 6e4;
}
function incrowdGameToEspnCompetition(g) {
if (!g) return null;
const _some = o => o && typeof o === "object" && Object.keys(o).length ? o : null;
const home = _some(g.home) || _some(g.local) || {};
const away = _some(g.away) || _some(g.road) || {};
const _hsRaw = home.score != null ? home.score : home.standingsScore;
const _asRaw = away.score != null ? away.score : away.standingsScore;
const _hsN = _hsRaw == null || typeof _hsRaw === "boolean" || String(_hsRaw).trim() === "" || !Number.isFinite(Number(_hsRaw)) || Number(_hsRaw) < 0 ? NaN : Number(_hsRaw);
const _asN = _asRaw == null || typeof _asRaw === "boolean" || String(_asRaw).trim() === "" || !Number.isFinite(Number(_asRaw)) || Number(_asRaw) < 0 ? NaN : Number(_asRaw);
const played = euroleagueGameIsPlayed(g) && bbFeedGameOver(g, home, away) && Number.isFinite(_hsN) && Number.isFinite(_asN);
const live = !played && (euroleagueGameIsLive(g) || euroleagueGameIsPlayed(g) && !bbFeedGameOver(g, home, away));
const quarter = live ? bbLiveQuarter(home, away) : 0;
const clock = live ? bbLiveFeedClock(euroleagueDisplayClock(g), quarter) : played ? euroleagueDisplayClock(g) : "";
const halfTime = live && quarter === 2 && /\bHT\b|HALF|\bEND\b|\bBREAK\b/i.test(clock);
const homeClub = home.club || home;
const awayClub = away.club || away;
const _shown = played ? 9 : quarter;
const homeLs = euroleagueQuartersToLinescores(home).slice(0, _shown);
const awayLs = euroleagueQuartersToLinescores(away).slice(0, _shown);
return {
id: String(g.id || g.identifier || g.code || ""),
status: {
displayClock: clock,
period: played ? Math.max(4, homeLs.length, awayLs.length) : quarter,
type: {
completed: !!played,
state: played ? "post" : live ? "in" : "pre",
name: played ? "STATUS_FINAL" : halfTime ? "STATUS_HALFTIME" : live ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
description: played ? "Final" : halfTime ? "Halftime" : live ? "In Progress" : "Scheduled",
shortDetail: played ? "FINAL" : live ? clock : "Sched"
}
},
competitors: [ {
homeAway: "home",
id: String(homeClub.code || home.code || home.id || ""),
score: Number.isFinite(_hsN) ? String(_hsN) : "",
team: {
id: String(homeClub.code || home.code || ""),
displayName: homeClub.name || home.name || "Home",
shortDisplayName: homeClub.abbreviatedName || home.abbreviatedName || ""
},
linescores: homeLs
}, {
homeAway: "away",
id: String(awayClub.code || away.code || away.id || ""),
score: Number.isFinite(_asN) ? String(_asN) : "",
team: {
id: String(awayClub.code || away.code || ""),
displayName: awayClub.name || away.name || "Away",
shortDisplayName: awayClub.abbreviatedName || away.abbreviatedName || ""
},
linescores: awayLs
} ]
};
}
function matchIncrowdGameByEventId(games, eventId) {
const eid = String(eventId ?? "");
if (!eid || !Array.isArray(games)) return null;
for (const k of [ "id", "identifier", "code" ]) {
const hit = games.filter(g => g && String(g[k] ?? "") === eid);
if (hit.length) return hit.length === 1 ? hit[0] : null;
}
return null;
}
