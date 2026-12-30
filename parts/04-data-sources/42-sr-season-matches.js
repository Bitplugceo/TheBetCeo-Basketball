/* PART of index.html. */
/* LOCKED INPUT srSeasonMatches: owner order, do not change. */
async function srSeasonMatches(league, preferredSeasonId, opts) {
const o = opts && typeof opts === "object" ? opts : {};
const minValidRows = Number.isFinite(o.minValidRows) ? Math.max(0, Number(o.minValidRows)) : 0;
const maxSeasonRequests = Number.isFinite(o.maxSeasons) && o.maxSeasons > 0 ? Number(o.maxSeasons) : 6;
const out = [];
const allIds = (await srSeasonIds(league)).map(String).filter((id, i, arr) => arr.indexOf(id) === i);
const preferred = preferredSeasonId == null ? "" : String(preferredSeasonId).trim();
const selectedIds = preferred && allIds.includes(preferred) ? [ preferred ].concat(allIds.filter(id => id !== preferred)) : allIds;
const targetNames = Array.from(new Set((Array.isArray(o.targetTeamNames) ? o.targetTeamNames : []).map(v => String(v || "").trim()).filter(Boolean).map(v => typeof normalizeTeamName === "function" ? normalizeTeamName(v) : v.toLowerCase())));
const targetCounts = Object.create(null);
const seenSeasonGameIds = new Map;
targetNames.forEach(name => {
targetCounts[name] = 0;
});
const minPerVenue = Number.isFinite(o.minValidRowsPerVenue) && o.minValidRowsPerVenue > 0 ? Number(o.minValidRowsPerVenue) : 0;
const targetVenueCounts = Object.create(null);
targetNames.forEach(name => {
targetVenueCounts[name] = { home: 0, away: 0 };
});
const isValidCompletedGame = g => !!(g && g.isEnded === 1 && Number.isSafeInteger(Number(g.home && g.home.score)) && Number.isSafeInteger(Number(g.away && g.away.score)) && Number(g.home.score) > 0 && Number(g.away.score) > 0);
const targetDepthReached = () => {
if (minValidRows <= 0) return false; /* no wish given: all asked seasons are read */
if (!targetNames.length) return false;
if (!targetNames.every(name => targetCounts[name] >= minValidRows)) return false;
if (minPerVenue > 0 && !targetNames.every(name => targetVenueCounts[name].home >= minPerVenue && targetVenueCounts[name].away >= minPerVenue)) return false;
return true;
};
const failedSeasons = [];
let seasonsQueried = 0;
for (const sid of selectedIds) {
if (targetDepthReached()) break;
if (seasonsQueried >= maxSeasonRequests) break;
seasonsQueried++;
try {
const d = await srGet("stats_season_fixtures2/" + sid, 6e4);
const matches = d && (d.matches || d.events || d.fixtures) || [];
matches.forEach(m => {
const g = srNormalizeMatch(m, league, sid);
if (!g) return;
const gid = String(g.id || g.srMatchId || "");
if (!gid) return;
/* a later copy of a game takes the place of the first one when only the later one is finished */
const had = seenSeasonGameIds.get(gid);
if (had !== undefined) {
if (isValidCompletedGame(out[had]) || !isValidCompletedGame(g)) return;
out[had] = g;
} else {
seenSeasonGameIds.set(gid, out.length);
out.push(g);
}
if (targetNames.length && isValidCompletedGame(g)) {
targetNames.forEach(name => {
const home = [ g.home && g.home.name, g.home && g.home.shortName ].filter(Boolean).some(v => (typeof normalizeTeamName === "function" ? normalizeTeamName(v) : String(v).toLowerCase()) === name);
const away = [ g.away && g.away.name, g.away && g.away.shortName ].filter(Boolean).some(v => (typeof normalizeTeamName === "function" ? normalizeTeamName(v) : String(v).toLowerCase()) === name);
if (home || away) targetCounts[name]++;
if (home) targetVenueCounts[name].home++; else if (away) targetVenueCounts[name].away++; /* one game, one place */
});
}
});
} catch (_e) {
failedSeasons.push(String(sid));
srDiagNote("season " + sid, _e);
}
}
const _coverageLimited = minValidRows > 0 && targetNames.length > 0 && !targetDepthReached();
const _teamCoverage = {};
targetNames.forEach(name => {
_teamCoverage[name] = {
validGames: targetCounts[name],
required: minValidRows,
complete: targetCounts[name] >= minValidRows,
homeGames: targetVenueCounts[name].home,
awayGames: targetVenueCounts[name].away,
requiredPerVenue: minPerVenue,
venueComplete: minPerVenue <= 0 || targetVenueCounts[name].home >= minPerVenue && targetVenueCounts[name].away >= minPerVenue
};
});
if (failedSeasons.length || _coverageLimited) {
try {
Object.defineProperty(out, "bbIncomplete", {
value: true,
enumerable: false,
configurable: true
});
Object.defineProperty(out, "bbFailedSeasons", {
value: failedSeasons.slice(),
enumerable: false,
configurable: true
});
Object.defineProperty(out, "bbTeamCoverage", {
value: _teamCoverage,
enumerable: false,
configurable: true
});
} catch (_flag) {}
if (!out.length && (failedSeasons.length === selectedIds.length || _coverageLimited)) throw new Error("Sportradar season history is incomplete for " + String(league || "") + " (" + failedSeasons.join(", ") + "); no complete target-team sample is available.");
}
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srResolveTeam: owner order, do not change. */
function srResolveTeam(name, games) {
const raw = String(name || "").trim();
if (!raw) return null;
if (/^\d+$/.test(raw)) return raw;
const seen = new Map;
(games || []).forEach(g => [ g.home, g.away ].forEach(t => {
if (t && t.code) {
const k = String(t.code);
if (!seen.has(k)) seen.set(k, new Set);
[ t.name, t.shortName ].filter(Boolean).forEach(v => seen.get(k).add(String(v)));
}
}));
const rows = Array.from(seen.entries()).map(([code, names]) => ({
code: code,
names: Array.from(names)
}));
const exact = rows.filter(r => r.names.some(v => normalizeTeamName(v) === normalizeTeamName(raw)));
if (exact.length === 1) return exact[0].code;
if (exact.length > 1) return null;
const ranked = rows.map(r => ({
code: r.code,
score: Math.max(0, ...r.names.map(v => typeof bbSportyNameScore2 === "function" && typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(raw, v) ? Math.max(bbSportyNameScore2(raw, v), window.BBTeams ? window.BBTeams.teamScore(raw, v) : 0) : 0))
})).sort((a, b) => b.score - a.score);
return ranked.length && ranked[0].score >= .92 && (!ranked[1] || ranked[0].score - ranked[1].score >= .12) ? ranked[0].code : null;
}
/* END LOCKED INPUT */
var BB_SR_PERIODS_KEY = "BB_SR_PERIODS_V1";
var BB_SR_NONE_TTL_MS = 10 * 60 * 1e3;
/* LOCKED INPUT srNegCacheActive: owner order, do not change. */
function srNegCacheActive(c, now) {
return !!(c && c.none && Number.isFinite(c.at) && now - c.at >= 0 && now - c.at < BB_SR_NONE_TTL_MS);
}
/* END LOCKED INPUT */
/* LOCKED INPUT srPeriodsLoad: owner order, do not change. */
function srPeriodsLoad() {
try {
var o = JSON.parse(localStorage.getItem(BB_SR_PERIODS_KEY) || "{}");
return o && typeof o === "object" && !Array.isArray(o) ? o : {}; /* a list is no store of games */
} catch (_e) {
return {};
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT srPeriodsSave: owner order, do not change. */
function srPeriodsSave(o) {
try {
var ks = Object.keys(o);
if (ks.length > 2500) {
ks.sort(function(a, b) {
return (o[a] && o[a].at || 0) - (o[b] && o[b].at || 0);
});
ks.slice(0, ks.length - 2e3).forEach(function(k) {
delete o[k];
});
}
localStorage.setItem(BB_SR_PERIODS_KEY, JSON.stringify(o));
} catch (_e) {
try {
localStorage.removeItem(BB_SR_PERIODS_KEY);
} catch (_e2) {}
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT srDiagNote: owner order, do not change. */
function srDiagNote(label, e) {
try {
const d = window.__bbSrFetchDiag;
if (d && Array.isArray(d.errors) && d.errors.length < 6) d.errors.push(label + ": " + String(e && e.message || e || "failed").slice(0, 80));
} catch (_dn) {}
}
/* END LOCKED INPUT */
/* LOCKED INPUT srNoResultsDiagnosis: owner order, do not change. */
function srNoResultsDiagnosis(games, idA, idB, nameA, nameB) {
const one = (id, nm) => {
const mine = (games || []).filter(g => g && g.home && g.away && id && (String(g.home.code) === String(id) || String(g.away.code) === String(id)));
const ended = mine.filter(g => g.isEnded);
const q4 = ended.filter(g => srSideHas4(g.home) && srSideHas4(g.away));
return String(nm || "team") + ": " + mine.length + " loaded, " + ended.length + " finished, " + q4.length + " with Q1-Q4";
};
const parts = [ one(idA, nameA), one(idB, nameB) ];
const e = window.__srQuarterEnrich;
if (e && e.need) parts.push("quarter lookup: " + e.need + " needed, " + (e.filled || 0) + " filled, " + (e.failed || 0) + " failed, " + (e.none || 0) + " without quarters");
const d = window.__bbSrFetchDiag;
if (d && d.errors && d.errors.length) parts.push("request errors: " + d.errors.join("; "));
return " (" + parts.join(" | ") + ")";
}
/* END LOCKED INPUT */
/* LOCKED INPUT srSideHas4: owner order, do not change. */
function srSideHas4(sd) {
var q = sd && sd.quarters;
if (!q) return false;
return [ "q1", "q2", "q3", "q4" ].every(function(k) {
return q[k] != null && String(q[k]).trim() !== "" && bbStrictFinite(q[k]) && Number(q[k]) >= 0;
});
}
/* END LOCKED INPUT */
/* LOCKED INPUT srQuartersFromPeriods: owner order, do not change. */
function srQuartersFromPeriods(per) {
if (!per) return null;
var h = [], a = [], hot = [], aot = [];
for (var i = 1; i <= 8; i++) {
var p = per["p" + i];
if (!p || p.home == null || p.away == null || !bbStrictFinite(p.home) || !bbStrictFinite(p.away) || !Number.isSafeInteger(Number(p.home)) || !Number.isSafeInteger(Number(p.away)) || Number(p.home) < 0 || Number(p.away) < 0) break;
if (i <= 4) {
h.push(Number(p.home));
a.push(Number(p.away));
} else {
hot.push(Number(p.home));
aot.push(Number(p.away));
}
}
if (h.length !== 4 || a.length !== 4 || hot.length !== aot.length) return null;
var regH = h.reduce(function(x, y) {
return x + y;
}, 0), regA = a.reduce(function(x, y) {
return x + y;
}, 0);
if (per.ot && bbStrictFinite(per.ot.home) && bbStrictFinite(per.ot.away)) {
var oH = Number(per.ot.home), oA = Number(per.ot.away);
/* a team may score nothing in an overtime; half points are none */
if (hot.length === 0 && Number.isSafeInteger(oH) && Number.isSafeInteger(oA) && oH >= regH && oA >= regA && (oH > regH || oA > regA)) {
hot.push(oH - regH);
aot.push(oA - regA);
}
}
return {
h: h,
a: a,
hot: hot,
aot: aot
};
}
/* END LOCKED INPUT */
/* LOCKED INPUT srSetQuarterDetail: owner order, do not change. */
function srSetQuarterDetail(side, regulation, overtime) {
if (!side || !Array.isArray(regulation) || regulation.length !== 4) return false;
var q = {
q1: regulation[0],
q2: regulation[1],
q3: regulation[2],
q4: regulation[3]
};
(Array.isArray(overtime) ? overtime : []).forEach(function(v, i) {
q["ot" + (i + 1)] = v;
});
side.quarters = q;
return true;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srSideRegulationPeriodsVerified: owner order, do not change. */
function srSideRegulationPeriodsVerified(side, game) {
if (!srSideHas4(side)) return false;
var q = side.quarters || side.partials || {};
var reg = [ q.q1, q.q2, q.q3, q.q4 ].map(Number);
if (!reg.every(function(v) {
return Number.isSafeInteger(v) && v >= 0;
})) return false;
var final = Number(side.score), regTotal = reg.reduce(function(a, b) {
return a + b;
}, 0);
if (!Number.isSafeInteger(final) || final <= 0 || regTotal > final) return false;
var gap = final - regTotal, extras = [];
for (var i = 1; i <= 4; i++) {
var raw = q["ot" + i];
if (raw == null || String(raw).trim() === "") break;
var v = Number(raw);
if (!Number.isSafeInteger(v) || v < 0) return false;
extras.push(v);
}
if (extras.length) return extras.reduce(function(a, b) {
return a + b;
}, 0) === gap;
return gap === 0 || gap <= 60 && (game && game.overtime === true || side.overtime === true); /* no overtime brings a team more than 60 points */
}
/* END LOCKED INPUT */
/* LOCKED INPUT srGameRegulationPeriodsVerified: owner order, do not change. */
function srGameRegulationPeriodsVerified(game) {
return !!game && srSideRegulationPeriodsVerified(game.home, game) && srSideRegulationPeriodsVerified(game.away, game);
}
/* END LOCKED INPUT */
