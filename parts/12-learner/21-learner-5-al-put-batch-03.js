/* PART of index.html. Inside installBBAutonomousLearner, piece 5 of 26. */
function bbIRBuildGameIndex() {
const idx = new Map;
try {
(g_bbAL.batches || []).forEach(b => { try { bbIRAddBatchGames(idx, b); } catch (_eOne) {} });
} catch (_e) {}
try {
const picks = [].concat(Array.isArray(g_trackerState && g_trackerState.activePicks) ? g_trackerState.activePicks : [], Array.isArray(g_trackerState && g_trackerState.archivedPicks) ? g_trackerState.archivedPicks : []);
if (typeof bbTmExtractGames === "function" && picks.length) {
const aliases = typeof bbTmLoad === "function" ? bbTmLoad(BB_TM_ALIAS_KEY, {}) : null;
bbTmExtractGames(picks, aliases).forEach(g => {
bbIRPushGame(idx, g.league, g.keyA, {
ts: g.ts,
scored: g.actA,
allowed: g.actB,
eventId: g.league + "|" + g.eventId,
lg: g.league
});
bbIRPushGame(idx, g.league, g.keyB, {
ts: g.ts,
scored: g.actB,
allowed: g.actA,
eventId: g.league + "|" + g.eventId,
lg: g.league
});
});
}
} catch (_e2) {}
idx.forEach(list => list.sort((a, b) => b.ts - a.ts));
return idx;
}
function bbIRRecomputeTeamForm(idx, teamKey, asOfMs, excludeEventId, n) {
const list = idx.get(teamKey);
if (!list) return {
games: [],
n: 0
};
const cutoff = Number(asOfMs);
const games = [];
for (let i = 0; i < list.length && games.length < n; i++) {
const g = list[i];
if (!(g.ts + BB_INPUT_REPAIR_COMPLETION_BOUND_MS < cutoff)) continue;
if (excludeEventId && String(g.eventId) === String(excludeEventId)) continue;
if (games.some(x => x.eventId === g.eventId || x.ts === g.ts)) continue;
games.push(g);
}
return {
games: games,
n: games.length
};
}
function bbIRNormTeam(v) {
return String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}
function bbIRBuildFactsIndex(F) {
const out = {
byName: new Map,
games: []
};
try {
if (!F || F.deferred || !Array.isArray(F.games) || !F.games.length) return out;
out.games = F.games;
const names = F.teamNames || {};
F.games.forEach((g, i) => {
if (!g || !g.c || !Array.isArray(g.c.ft) || !bbStrictFinite(g.c.ft[0]) || !bbStrictFinite(g.c.ft[1])) return;
[ g.h, g.a ].forEach(id => {
const nm = bbIRNormTeam(names[id] || String(id || "").replace(/^name:/, ""));
if (!nm) return;
let e = out.byName.get(nm);
if (!e) out.byName.set(nm, e = new Map);
let l = e.get(id);
if (!l) e.set(id, l = []);
l.push(i);
});
});
} catch (_e) {}
return out;
}
