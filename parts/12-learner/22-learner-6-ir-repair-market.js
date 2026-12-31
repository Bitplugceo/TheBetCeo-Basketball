/* PART of index.html. Inside installBBAutonomousLearner, piece 6 of 26. */
function bbIRWindow(teamGames, cutoffMs, period) {
if (typeof window !== "undefined" && window.BBEvidence && typeof window.BBEvidence.pointInTimeWindow === "function") return window.BBEvidence.pointInTimeWindow(teamGames, {
cutoffMs: cutoffMs,
n: BB_INPUT_REPAIR_WINDOW,
period: period
});
const once = new Set, real = v => (typeof v === "number" || typeof v === "string" && v.trim() !== "") && Number(v) >= 0 && Number.isFinite(Number(v));
const elig = teamGames.filter(g => g.final && Number(g.scheduledAt) + BB_INPUT_REPAIR_COMPLETION_BOUND_MS < cutoffMs).map(g => {
const v = period === "ft" ? [ g.scored, g.allowed ] : g.periods && g.periods[period];
if (!v || !real(v[0]) || !real(v[1]) || g.id != null && g.id !== "" && once.has(String(g.id))) return null;
once.add(String(g.id));
return {
id: g.id,
orderMs: Number(g.scheduledAt),
scored: Number(v[0]),
allowed: Number(v[1])
};
}).filter(Boolean).sort((a, b) => b.orderMs - a.orderMs).slice(0, BB_INPUT_REPAIR_WINDOW);
return {
ok: true,
n: elig.length,
status: elig.length >= BB_INPUT_REPAIR_WINDOW ? "COMPLETE" : elig.length ? "PARTIAL" : "EMPTY",
games: elig,
scored: elig.map(g => g.scored),
allowed: elig.map(g => g.allowed)
};
}
function bbIRStoredTeamDelta(stored, rebuilt) {
const b = Array.isArray(rebuilt) ? rebuilt : [], real = v => (typeof v === "number" || typeof v === "string" && v.trim() !== "") && Number.isFinite(Number(v));
const gaps = (Array.isArray(stored) ? stored : []).slice(0, 5).map((v, i) => real(v) && real(b[i]) ? Math.abs(Number(v) - Number(b[i])) : null).filter(v => v !== null);
return gaps.length < 3 ? null : gaps.reduce((s, v) => s + v, 0) / gaps.length;
}
function bbIRRepairMarket(batch, m, idx, counts, fx) {
if (!batch || !m || m.repairedInputs && Number(m.repairedInputs.version) >= BB_INPUT_REPAIR_VERSION) return "ALREADY";
const mk = String(m.marketKey || "").toLowerCase();
if (!BB_INPUT_REPAIR_MARKETS.includes(mk)) return "SKIP_MARKET";
const capturedAtMs = Number(batch.capturedAtMs), eventDateMs = Number(batch.eventDateMs);
if (!Number.isFinite(capturedAtMs) || !Number.isFinite(eventDateMs) || capturedAtMs >= eventDateMs) return "SKIP_TIMING";
const period = /^h1/.test(mk) ? "h1" : "ft";
let source = "facts_store", tA = null, tB = null, identity = null;
if (fx && fx.games && fx.games.length) {
const ga = bbIRFactsTeamGames(fx, batch.league, batch.teamAName), gb = bbIRFactsTeamGames(fx, batch.league, batch.teamBName);
if (ga.status === "OK" && gb.status === "OK" && ga.teamId !== gb.teamId) {
tA = bbIRWindow(ga.games, capturedAtMs, period);
tB = bbIRWindow(gb.games, capturedAtMs, period);
identity = {
teamA: ga.teamId,
teamB: gb.teamId
};
} else if (ga.status === "AMBIGUOUS_TEAM_IDENTITY" || gb.status === "AMBIGUOUS_TEAM_IDENTITY") {
counts.ambiguousIdentity = (counts.ambiguousIdentity || 0) + 1;
return "AMBIGUOUS_TEAM_IDENTITY";
}
}
const first = period === "ft" && tA && tB && Math.min(tA.n, tB.n) < BB_INPUT_REPAIR_WINDOW ? [ tA, tB, identity ] : null;
if (!tA || !tB || first) {
if (period !== "ft") {
counts.periodUnavailable = (counts.periodUnavailable || 0) + 1;
return "PERIOD_UNAVAILABLE";
}
source = "ledger_tracker_game_index";
const excludeEventId = bbIRNormLg(batch.league) + "|" + String(batch.eventId || batch.eventKey || "");
const keyA = bbIRTeamKey(batch.league, batch.teamAId, batch.teamAName);
const keyB = bbIRTeamKey(batch.league, batch.teamBId, batch.teamBName);
const noKeys = !keyA || !keyB || keyA === keyB;
if (noKeys && !first) return "SKIP_TEAMS";
const none = { n: 0, games: [] };
const fA = noKeys ? none : bbIRRecomputeTeamForm(idx, keyA, capturedAtMs, excludeEventId, BB_INPUT_REPAIR_WINDOW);
const fB = noKeys ? none : bbIRRecomputeTeamForm(idx, keyB, capturedAtMs, excludeEventId, BB_INPUT_REPAIR_WINDOW);
const wrap = f => ({
n: f.n,
status: f.n >= BB_INPUT_REPAIR_WINDOW ? "COMPLETE" : f.n ? "PARTIAL" : "EMPTY",
games: f.games.map(g => ({
id: g.eventId
})),
scored: f.games.map(g => g.scored),
allowed: f.games.map(g => g.allowed)
});
tA = wrap(fA);
tB = wrap(fB);
identity = {
teamA: keyA,
teamB: keyB
};
if (first && Math.min(tA.n, tB.n) <= Math.min(first[0].n, first[1].n)) {
[ tA, tB, identity ] = first;
source = "facts_store";
}
}
if (tA.n < BB_INPUT_REPAIR_MIN_GAMES || tB.n < BB_INPUT_REPAIR_MIN_GAMES) {
counts.insufficientGames = (counts.insufficientGames || 0) + 1;
return "INSUFFICIENT_GAMES";
}
const stored = batch.omegaCtx && batch.omegaCtx.series && batch.omegaCtx.series[mk] || null;
const dA = stored ? bbIRStoredTeamDelta(stored.aS, tA.scored) : null;
const dB = stored ? bbIRStoredTeamDelta(stored.bS, tB.scored) : null;
const dAA = stored ? bbIRStoredTeamDelta(stored.aA, tA.allowed) : null, dBA = stored ? bbIRStoredTeamDelta(stored.bA, tB.allowed) : null;
const ds = [ dA, dB, dAA, dBA ].filter(v => v != null);
let status = "NO_STORED_SERIES";
if (ds.length) status = Math.max.apply(null, ds) <= BB_INPUT_REPAIR_TOLERANCE_PTS ? "OK" : "MISMATCH_CORRECTED";
