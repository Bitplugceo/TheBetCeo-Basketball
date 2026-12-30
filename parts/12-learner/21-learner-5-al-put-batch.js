/* PART of index.html. Inside installBBAutonomousLearner, piece 5 of 26. */
function bbALPutBatch(batch) {
if (!batch || !batch.id) return Promise.resolve(false);
bbALSealOriginalPredictionSnapshot(batch, false);
if (batch.__bbALApproxBytes) { if (!bbALSizeEstimateDirty && bbALApproxBytesById.has(batch.id)) bbALUpdateBatchSizeEstimate(batch); else delete batch.__bbALApproxBytes; } /* it changed, so its size is measured again */
try {
if (window.bbDurable) window.bbDurable.mirrorBatch(batch);
} catch (_dm) {}
if (bbALDB) {
return new Promise(resolve => {
bbALPutQueue.push({
batch: batch,
resolve: resolve
});
if (bbALPutScheduled) return;
bbALPutScheduled = true;
const run = () => {
const items = bbALPutQueue.splice(0, 100);
if (!items.length) {
bbALPutScheduled = false;
return Promise.resolve();
}
return new Promise(done => {
const db = bbALDB;
const fin = ok => {
if (fin.__done) return;
fin.__done = true;
if (!ok) {
items.forEach(i => {
bbALLost.add(i.batch.id);
try {
bbALFallbackBatchWriteQueue.delete(i.batch.id);
bbALFallbackBatchWriteQueue.set(i.batch.id, i.batch);
} catch (_q) {}
});
try {
if (bbALFallbackBatchWriteTimer == null) bbALFallbackBatchWriteTimer = setTimeout(bbALFlushFallbackBatchWrites, 80);
} catch (_t) {}
}
items.forEach(i => i.resolve(ok));
done();
};
if (!db) {
fin(false);
return;
}
try {
const tx = db.transaction([ "batches" ], "readwrite"), store = tx.objectStore("batches");
items.forEach(i => store.put(i.batch));
tx.oncomplete = function() {
fin(true);
};
tx.onerror = function() {
g_bbAL.fallbackWarning = "A batch could not be saved to IndexedDB; queued in the localStorage fallback. Export the learner data soon.";
fin(false);
};
tx.onabort = function() {
fin(false);
};
} catch (_e) {
fin(false);
if (_e && _e.name === "InvalidStateError") bbALDropped(db);
}
}).then(() => {
if (bbALPutQueue.length) return run();
bbALPutScheduled = false;
});
};
bbALWriteChain = bbALWriteChain.then(run, run);
});
}
bbALLost.add(batch.id);
return new Promise(resolve => {
bbALFallbackBatchWriteQueue.delete(batch.id);
bbALFallbackBatchWriteQueue.set(batch.id, batch);
bbALFallbackBatchWriteResolvers.push(resolve);
if (bbALFallbackBatchWriteTimer == null) bbALFallbackBatchWriteTimer = setTimeout(bbALFlushFallbackBatchWrites, 80);
});
}
function bbALSaveBatch(batch) {
try {
bbALVaultQueueBatch(batch);
} catch (_vq) {}
return bbALPutBatch(batch);
}
function bbALRecomputeBatch(batch) {
batch.markets = (Array.isArray(batch.markets) ? batch.markets : []).filter((m) => m && typeof m === "object");
batch.settledMarketCount = batch.markets.filter(m => !!m.result).length;
batch.trainingEligibleCount = batch.markets.filter(m => bbALRecordPregameEligible(batch, m) && m.actualValue != null).length;
batch.status = !batch.markets.length ? "NO MARKETS" : batch.markets.every(m => !!m.result || !!m.settlementNote) ? "SETTLED / REVIEWED" : batch.settledMarketCount ? "PARTLY SETTLED" : "PENDING";
}
const BB_INPUT_REPAIR_VERSION = 4;
const BB_INPUT_REPAIR_STATE_KEY = "BB_INPUT_REPAIR_STATE_V1";
const BB_INPUT_REPAIR_TOLERANCE_PTS = 1;
const BB_INPUT_REPAIR_MIN_GAMES = 1;
const BB_INPUT_REPAIR_WINDOW = 10;
const BB_INPUT_REPAIR_COMPLETION_BOUND_MS = 3.5 * 3600 * 1000;
const BB_INPUT_REPAIR_MARKETS = [ "ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b", "winner", "handicap" ];
function bbIRLoadState() {
try {
const s = JSON.parse(localStorage.getItem(BB_INPUT_REPAIR_STATE_KEY) || "null");
if (s && typeof s === "object" && !Array.isArray(s)) return s;
} catch (_e) {}
return {
phase: "idle",
cursor: 0,
counts: {},
version: 0
};
}
function bbIRPersistState(state) {
try {
state.lastPersistAt = Date.now();
localStorage.setItem(BB_INPUT_REPAIR_STATE_KEY, JSON.stringify(state));
} catch (_e) {}
}
function bbIRNormLg(lg) {
return typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(lg || "unknown") : String(lg || "unknown").toLowerCase().trim();
}
function bbIRTeamKey(league, id, name) {
try {
if (typeof bbTeamKey === "function") return bbTeamKey(league, id, name, null);
} catch (_e) {}
const lg = bbIRNormLg(league);
const cid = id == null ? "" : String(id).trim();
if (/^\d+$/.test(cid)) return lg + ":id:" + cid.replace(/^0+(?=\d)/, "");
const nm = String(name || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "");
return nm ? lg + ":n:" + nm : "";
}
function bbIRPushGame(idx, lg, key, game) {
if (!key || !Number.isFinite(game.ts) || !Number.isFinite(game.scored) || !Number.isFinite(game.allowed)) return;
let list = idx.get(key);
if (!list) idx.set(key, list = []);
list.push(game);
}
function bbIRAddBatchGames(idx, batch) {
if (!batch || !batch.league) return;
const lg = bbIRNormLg(batch.league);
const ts = Number(batch.eventDateMs);
if (!Number.isFinite(ts)) return;
const keyA = bbIRTeamKey(batch.league, batch.teamAId, batch.teamAName);
const keyB = bbIRTeamKey(batch.league, batch.teamBId, batch.teamBName);
if (!keyA || !keyB || keyA === keyB) return;
let actA = NaN, actB = NaN, total = NaN, clash = false;
(Array.isArray(batch.markets) ? batch.markets : []).forEach(m => {
const mk = String(m && m.marketKey || "").toLowerCase();
const v = bbALNum(m && m.actualValue);
if (v == null) return;
const had = mk === "team_a" ? actA : mk === "team_b" ? actB : mk === "ft" ? total : v;
if (Number.isFinite(had) && had !== v) clash = true;
if (mk === "team_a") actA = v;
else if (mk === "team_b") actB = v;
else if (mk === "ft") total = v;
});
if (!Number.isFinite(actA) && Number.isFinite(actB) && Number.isFinite(total)) actA = total - actB;
if (!Number.isFinite(actB) && Number.isFinite(actA) && Number.isFinite(total)) actB = total - actA;
if (clash || ![ actA, actB ].every(v => Number.isInteger(v) && v >= 0) || Number.isFinite(total) && Math.abs(actA + actB - total) > 0.5) return;
const gid = lg + "|" + String(batch.eventId || batch.eventKey || keyA + "|" + keyB + "|" + ts);
bbIRPushGame(idx, lg, keyA, {
ts: ts,
scored: actA,
allowed: actB,
eventId: gid,
lg: lg
});
bbIRPushGame(idx, lg, keyB, {
ts: ts,
scored: actB,
allowed: actA,
eventId: gid,
lg: lg
});
}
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
function bbIRFactsTeamGames(fx, league, teamName) {
const nm = bbIRNormTeam(teamName);
const ids = nm && fx.byName.get(nm);
if (!ids || !ids.size) return {
status: "NO_FACTS_HISTORY",
games: []
};
const lg = bbIRNormLg(league);
const scoped = [];
ids.forEach((idxs, id) => {
const games = idxs.map(i => fx.games[i]).filter(g => g && g.ut && (bbIRNormLg(g.ut) === lg || String(g.ut).toLowerCase() === String(lg).toLowerCase()));
if (games.length) scoped.push({
id: id,
games: games
});
});
if (!scoped.length) return {
status: "NO_FACTS_HISTORY_IN_LEAGUE",
games: []
};
if (scoped.length > 1) return {
status: "AMBIGUOUS_TEAM_IDENTITY",
games: []
};
const id = scoped[0].id;
return {
status: "OK",
teamId: id,
games: scoped[0].games.map(g => {
const home = g.h === id;
const per = {};
[ "h1", "h2", "q1", "q2", "q3", "q4" ].forEach(k => {
const c = g.c && g.c[k];
if (c) per[k] = home ? [ c[0], c[1] ] : [ c[1], c[0] ];
});
return {
id: String(g.id),
final: true,
scheduledAt: Number(g.t),
competitionId: g.competitionId == null ? null : String(g.competitionId),
scored: home ? g.c.ft[0] : g.c.ft[1],
allowed: home ? g.c.ft[1] : g.c.ft[0],
periods: per
};
})
};
}
