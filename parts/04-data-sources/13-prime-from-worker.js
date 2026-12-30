/* PART of index.html. */
/* LOCKED INPUT bbEspnCompetitionIdentity: owner order, do not change. */
function bbEspnCompetitionIdentity(ev, comp, leagueKey, scheduleMeta) {
try {
const slug = (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(leagueKey) : "") || String(leagueKey || "").toLowerCase().trim();
if (!slug) return "";
const leagueId = slug;
const stageRaw = ev && ev.seasonType && ev.seasonType.type != null ? ev.seasonType.type : ev && ev.season && ev.season.type != null ? ev.season.type : comp && comp.season && comp.season.type != null ? comp.season.type : scheduleMeta && scheduleMeta.stype;
const stage = stageRaw == null || String(stageRaw).trim() === "" ? "unknown" : String(stageRaw).trim();
const tournament = ev && (ev.tournament && (ev.tournament.id || ev.tournament.slug) || ev.competition && (ev.competition.id || ev.competition.slug));
const tournamentPart = tournament != null && String(tournament).trim() !== "" ? "tournament:" + String(tournament) : "no-tournament";
return "espn:" + String(leagueId) + ":competition:" + tournamentPart + ":stage:" + String(stage);
} catch (_e) {
return "";
}
}
/* END LOCKED INPUT */
/* which pack of the helper server a pick was made from: its shape and the time it was built */
function bbPackStampOf(a, b) {
const s = window.__bbPackUsed;
return s && a && b && s.pair === [ String(a), String(b) ].sort().join(":") ? { shape: s.shape, builtAt: s.builtAt } : null;
}
async function bbPrimeFromWorker(espnBase, league, teamAId, teamBId) {
try {
if (typeof window !== "undefined" && window.__bbFreshHistoryRetry === true) return false;
if (typeof WORKER_BASE_URL === "undefined" || !WORKER_BASE_URL) return false;
try {
if (typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null)) return false;
} catch (_e0) {}
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
const rules = typeof getLeagueFetchRulesForLeague === "function" ? getLeagueFetchRulesForLeague(lk) : null;
if (!rules) return false;
let j = null;
try {
let _pk = typeof bbPackGet === "function" ? bbPackGet(lk, teamAId, teamBId) : null;
if (!_pk && typeof bbPackFetchPair === "function") _pk = await bbPackFetchPair(lk, teamAId, teamBId);
if (_pk) j = _pk;
} catch (_ePk) {
j = null;
}
if (!j) {
const ctrl = new AbortController;
const tm = setTimeout(() => ctrl.abort(), 2e3);
try {
const r = await fetch(WORKER_BASE_URL + "/bb/pair?league=" + encodeURIComponent(lk) + "&a=" + encodeURIComponent(teamAId) + "&b=" + encodeURIComponent(teamBId), {
signal: ctrl.signal,
cache: "no-store"
});
if (!r.ok) return false;
j = await r.json();
} finally {
clearTimeout(tm);
}
}
if (!j || !j.ok) return false;
const season = getCurrentSeasonYear(lk), nSeasons = Math.max(2, Number(rules.recentSeasons) || 2);
const types = (rules.scheduleTypes || []).map(String);
const sums = [];
let teamsOk = false, h2hOk = false;
if (j.fresh && j.a && j.b) {
const map = {};
let good = true;
for (const b of [ j.a, j.b ]) {
const usableIds = function(list) {
return Array.from(new Set(Array.isArray(list) ? list.map(String) : [])).filter(function(id) {
const g = b.games && b.games[id];
return !!(g && g.ev && g.sum);
});
};
const historyCounts = {
overall: usableIds(b.overall).length,
home: usableIds(b.home).length,
away: usableIds(b.away).length
};
if (historyCounts.overall < 10 || historyCounts.home < 5 || historyCounts.away < 5) {
good = false;
try {
engineDebug("Worker schedule cache skipped: L10 overall contract not met; using live schedule history", {
teamId: b.teamId,
historyCounts: historyCounts
});
} catch (_workerDiag) {}
break;
}
const ids = Array.from(new Set([].concat(b.overall || [], b.home || [], b.away || []).map(String)));
const groups = {};
let placed = 0;
for (const id of ids) {
const g = b.games && b.games[id];
if (!g || !g.ev || !g.sum) {
good = false;
break;
}
(groups[g.s + ":" + g.t] = groups[g.s + ":" + g.t] || []).push(g.ev);
sums.push([ id, g.sum ]);
}
if (!good) break;
for (let i = 0; i < nSeasons; i++) for (const st of types) {
const evs = groups[String(season - i) + ":" + st] || [];
placed += evs.length;
map[espnBase + ":sched:" + b.teamId + ":" + (season - i) + ":" + st] = {
events: evs
};
}
if (placed !== ids.length) {
good = false;
break;
}
}
if (good) {
window.__bbPrimedSched = {
exp: Date.now() + 3e4,
map: map
};
teamsOk = true;
}
}
try {
const h = j.h2hReady && j.h2h;
if (h && h.meetings && Number(h.curSeason) === Number(season)) {
const ids = Object.keys(h.meetings), htypes = (h.types || []).map(String), first = Number(h.firstSeason) || 2022;
const groups = {};
let bad = false;
ids.forEach(function(id) {
const m = h.meetings[id];
if (!m || !m.ev || !m.sum) {
bad = true;
return;
}
(groups[m.s + ":" + m.t] = groups[m.s + ":" + m.t] || []).push(m.ev);
sums.push([ id, m.sum ]);
});
if (!bad) {
let lookback = 4;
try {
const lb = getParam("h2hLookbackSeasons", lk, "ft");
if (lb != null && isFinite(lb)) lookback = Number(lb);
} catch (_e2) {}
const lowS = Math.max(season - lookback, first);
const hmap = {};
let placed = 0;
[ String(teamAId), String(teamBId) ].forEach(function(tid, ti) {
for (let s = season; s >= lowS; s--) for (const st of htypes) {
const evs = s >= first ? groups[s + ":" + st] || [] : [];
if (ti === 0) placed += evs.length;
hmap[espnBase + ":sched:" + tid + ":" + s + ":" + st] = {
events: evs
};
}
});
if (placed === ids.length) {
window.__bbPrimedH2H = {
exp: Date.now() + 3e4,
map: hmap
};
h2hOk = true;
}
}
}
} catch (_e3) {}
if (!teamsOk && !h2hOk) return false;
sums.forEach(function(p) {
cacheSet(_summaryCache, espnBase + ":sum:" + p[0], Promise.resolve(p[1]));
});
try {
engineDebug("Worker cache primed", {
league: lk,
teams: teamsOk,
h2h: h2hOk
});
} catch (_e1) {}
window.__bbPackUsed = { pair: [ String(teamAId), String(teamBId) ].sort().join(":"), shape: Number(j.shape) || null, builtAt: Number(j.builtAt) || null };
return true;
} catch (_e) {
return false;
}
}
