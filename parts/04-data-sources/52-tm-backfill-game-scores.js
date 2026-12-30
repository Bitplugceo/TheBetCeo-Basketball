/* PART of index.html. */
function bbTmExtractGames(picks, aliases) {
const byEvent = new Map;
(picks || []).forEach(p => {
if (!p || !p.eventId || !bbTmIsSettled(p)) return;
const lg = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "unknown") : String(p.league || "unknown").toLowerCase().trim();
const keyA = bbTeamKey(lg, p.homeId, p.homeTeam, aliases);
const keyB = bbTeamKey(lg, p.awayId, p.awayTeam, aliases);
if (!keyA || !keyB || keyA === keyB) return;
const id = lg + "|" + String(p.eventId);
let g = byEvent.get(id);
/* the same game saved in the other order: its points would go to the wrong team */
if (g && g.keyA !== keyA) return;
if (g && g.keyB !== keyB) return;
if (!g) {
g = {
eventId: String(p.eventId),
league: lg,
keyA: keyA,
keyB: keyB,
nameA: p.homeTeam,
nameB: p.awayTeam,
ts: NaN,
actA: NaN,
actB: NaN,
actTotal: NaN,
actH1A: NaN,
actH1B: NaN,
actH1Total: NaN,
projA: NaN,
projB: NaN,
projTotal: NaN,
projH1Total: NaN,
baseFromMemory: false
};
byEvent.set(id, g);
}
const ts = bbTmGameTs(p);
if (Number.isFinite(ts) && (!Number.isFinite(g.ts) || ts < g.ts)) g.ts = ts;
const mk = String(p.marketKey || "").toLowerCase();
const set = (field, v) => {
if (!Number.isFinite(g[field]) && Number.isFinite(v) && !(v < 0 && /^act(?!Margin)/.test(field))) g[field] = v;
};
const gs = p.gameScore;
if (gs && typeof gs === "object") {
set("actA", bbTmNum(gs.a));
set("actB", bbTmNum(gs.b));
set("actH1A", bbTmNum(gs.h1a));
set("actH1B", bbTmNum(gs.h1b));
}
const act = typeof actualForMarket === "function" ? actualForMarket(p) : NaN;
if (mk === "team_a") set("actA", act); else if (mk === "team_b") set("actB", act); else if (mk === "ft") set("actTotal", act); else if (mk === "h1") set("actH1Total", act); else if (mk === "h1_team_a") set("actH1A", act); else if (mk === "h1_team_b") set("actH1B", act);
{
const sl = bbTmParseScoreline(p.actualScore);
const per = mk === "h1" || mk.indexOf("h1_") === 0 ? "h1" : [ "ft", "team_a", "team_b", "winner", "handicap" ].includes(mk) ? "ft" : null;
if (sl) {
if (per === "ft") {
set("actA", sl.a);
set("actB", sl.b);
} else if (per === "h1") {
set("actH1A", sl.a);
set("actH1B", sl.b);
}
}
}
if (!g.baseFromMemory) {
const pr = bbTmNum(p.projection);
if (mk === "team_a") set("projA", pr); else if (mk === "team_b") set("projB", pr); else if (mk === "ft") set("projTotal", pr); else if (mk === "h1") set("projH1Total", pr);
}
});
const out = [];
byEvent.forEach(g => {
if (!Number.isFinite(g.actTotal) && Number.isFinite(g.actA) && Number.isFinite(g.actB)) g.actTotal = g.actA + g.actB;
if (!Number.isFinite(g.actH1Total) && Number.isFinite(g.actH1A) && Number.isFinite(g.actH1B)) g.actH1Total = g.actH1A + g.actH1B;
if (!Number.isFinite(g.projTotal) && Number.isFinite(g.projA) && Number.isFinite(g.projB)) g.projTotal = g.projA + g.projB;
if (Number.isFinite(g.actA) && Number.isFinite(g.projA)) g.resA = g.actA - g.projA;
if (Number.isFinite(g.actB) && Number.isFinite(g.projB)) g.resB = g.actB - g.projB;
if (Number.isFinite(g.resA) && Number.isFinite(g.resB)) {
g.resTotal = g.resA + g.resB;
} else if (Number.isFinite(g.actTotal) && Number.isFinite(g.projTotal)) {
g.resTotal = g.actTotal - g.projTotal;
}
g.actMargin = Number.isFinite(g.actA) && Number.isFinite(g.actB) ? g.actA - g.actB : NaN;
if (Number.isFinite(g.resTotal) || Number.isFinite(g.actMargin) || Number.isFinite(g.resA) || Number.isFinite(g.resB)) out.push(g);
});
return out;
}
function bbTmAllTrackedPicks() {
try {
if (typeof getCanonicalTrackedPicksPool === "function") return getCanonicalTrackedPicksPool();
const st = AppState?.tracker?.state || {};
return [ ...Array.isArray(st.activePicks) ? st.activePicks : [], ...Array.isArray(st.archivedPicks) ? st.archivedPicks : [] ];
} catch (_e) {
return [];
}
}
const BB_TM_BACKFILL_KEY = "bb_team_memory_backfill_v1";
const BB_TM_BACKFILL_MAX = 25;
let g_bbTmBackfillAt = 0;
let g_bbTmBackfillBusy = false;
let g_bbTmBackfillPromise = null;
let g_bbTmBackfillController = null;
function bbTmScoreFromCompetition(competition, homeId, league) {
const comps = competition && competition.competitors || [];
if (!bbIsCompetitionFinalStatus(competition) || bbEspnNotPlayed(competition && competition.status)) return null;
const home = comps.find(c => c && c.homeAway === "home") || comps[0];
const away = comps.find(c => c && c.homeAway === "away") || comps[1];
if (!home || !away) return null;
const val = v => bbWholeScore(v), upTo = (h, all) => h != null && h <= all ? h : null;
const sH = val(home.score), sA = val(away.score);
if (!(sH > 0 && sA > 0)) return null;
const id = String(homeId == null ? "" : homeId);
if (!id) return null;
let aIsHome;
if (id === String(home.id == null ? "" : home.id)) aIsHome = true; else if (id === String(away.id == null ? "" : away.id)) aIsHome = false; else return null;
const ls = c => (Array.isArray(c.linescores) ? c.linescores : []).map(val);
const lh = ls(home), la = ls(away);
const halves = getLeagueRegulationPeriods(league) === 2, firstHalf = x => halves ? x.length >= 2 && Number.isFinite(x[0]) ? x[0] : null : x.length >= 4 && Number.isFinite(x[0] + x[1]) ? x[0] + x[1] : null;
const h1h = upTo(firstHalf(lh), sH), h1a = upTo(firstHalf(la), sA);
return aIsHome ? {
a: sH,
b: sA,
h1a: h1h,
h1b: h1a
} : {
a: sA,
b: sH,
h1a: h1a,
h1b: h1h
};
}
function bbTmBackfillCandidates(picks, attempted, now) {
const byEvent = new Map;
(picks || []).forEach(p => {
if (!p || !p.eventId || !bbTmIsSettled(p) || bbEarlySettled(p)) return;
const k = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()) + "|" + String(p.eventId);
const e = byEvent.get(k) || {
key: k,
league: p.league,
eventId: p.eventId,
homeId: p.homeId,
picks: [],
has: false
};
if (p.gameScore && bbTmNum(p.gameScore.a) > 0 && bbTmNum(p.gameScore.b) > 0) e.has = true;
if (!e.homeId && p.homeId) e.homeId = p.homeId;
e.picks.push(p);
byEvent.set(k, e);
});
const retryMs = 3 * 864e5;
return [ ...byEvent.values() ].filter(e => !e.has && e.homeId && !(attempted[e.key] <= now && now - attempted[e.key] < retryMs));
}
async function bbTmBackfillGameScores(opts) {
const o = opts || {};
const now = Date.now();
if (g_bbTmBackfillBusy) {
const joined = g_bbTmBackfillPromise || Promise.resolve({
filled: 0,
tried: 0,
skipped: true,
reason: "in_flight_without_joinable_promise"
});
if (o.signal && g_bbTmBackfillController) {
const abortJoinedBackfill = () => {
try {
if (g_bbTmBackfillController) g_bbTmBackfillController.abort();
} catch (_e) {}
};
if (o.signal.aborted) abortJoinedBackfill(); else {
o.signal.addEventListener("abort", abortJoinedBackfill, {
once: true
});
return joined.finally(() => {
try {
o.signal.removeEventListener("abort", abortJoinedBackfill);
} catch (_e) {}
});
}
}
return joined;
}
if (!o.force && now - g_bbTmBackfillAt < 10 * 60 * 1e3) return {
filled: 0,
tried: 0,
skipped: true
};
if (!bbTeamMemoryEnabled()) return {
filled: 0,
tried: 0,
skipped: true
};
g_bbTmBackfillBusy = true;
g_bbTmBackfillAt = now;
const controller = new AbortController;
g_bbTmBackfillController = controller;
const outerSignal = o.signal || null;
const relayAbort = () => {
try {
controller.abort();
} catch (_e) {}
};
if (outerSignal) {
if (outerSignal.aborted) relayAbort(); else outerSignal.addEventListener("abort", relayAbort, {
once: true
});
}
const signal = controller.signal;
const work = async function() {
let filled = 0, tried = 0;
const attempted = bbTmLoad(BB_TM_BACKFILL_KEY, {});
const fetcher = o.fetchCompetition || bbTmFetchCompetition;
const todo = bbTmBackfillCandidates(o.picks || bbTmAllTrackedPicks(), attempted, now).slice(0, o.max || BB_TM_BACKFILL_MAX);
const pool = bbRdLimiter(BB_RD_FETCH_POOL);
await Promise.all(todo.map(e => pool(async () => {
if (signal.aborted) throw new Error("Team-score backfill aborted before the next event.");
tried++;
let comp = null;
try {
comp = await fetcher(e.league, e.eventId, signal);
} catch (_e) {
if (signal.aborted) throw _e;
comp = null;
}
if (signal.aborted) throw new Error("Team-score backfill aborted after provider response; no late score write was applied.");
const gs = comp ? bbTmScoreFromCompetition(comp, e.homeId, e.league || e.l) : null;
if (gs) {
const live = o.picks ? e.picks : bbTmRawTrackedPicks().filter(p => p && String(p.eventId) === String(e.eventId) && (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()) === (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(e.league || "") : String(e.league || "").toLowerCase().trim()));
if (signal.aborted) throw new Error("Team-score backfill aborted before applying score updates.");
live.forEach(p => {
if (String(p.homeId || "") === String(e.homeId)) p.gameScore = {
...gs
};
});
filled++;
delete attempted[e.key];
} else {
attempted[e.key] = now;
}
})));
if (signal.aborted) throw new Error("Team-score backfill aborted before persisting attempt metadata.");
bbTmSave(BB_TM_BACKFILL_KEY, attempted);
if (filled && !o.picks && typeof forceTrackerSaveNow === "function") {
if (signal.aborted) throw new Error("Team-score backfill aborted before the final tracker save.");
try {
await forceTrackerSaveNow([]);
} catch (_s) {}
}
return {
filled: filled,
tried: tried,
skipped: false
};
}();
g_bbTmBackfillPromise = work;
try {
return await work;
} finally {
if (outerSignal) {
try {
outerSignal.removeEventListener("abort", relayAbort);
} catch (_e) {}
}
if (g_bbTmBackfillPromise === work) g_bbTmBackfillPromise = null;
if (g_bbTmBackfillController === controller) g_bbTmBackfillController = null;
g_bbTmBackfillBusy = false;
}
}
function bbTmRawTrackedPicks() {
try {
const st = AppState?.tracker?.state || {};
return [ ...Array.isArray(st.activePicks) ? st.activePicks : [], ...Array.isArray(st.archivedPicks) ? st.archivedPicks : [] ];
} catch (_e) {
return [];
}
}
