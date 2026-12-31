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
