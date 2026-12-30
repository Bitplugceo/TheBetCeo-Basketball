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
const complete = tA.n >= BB_INPUT_REPAIR_WINDOW && tB.n >= BB_INPUT_REPAIR_WINDOW;
counts.marketsRepaired = (counts.marketsRepaired || 0) + 1;
if (complete) counts.complete10 = (counts.complete10 || 0) + 1; else counts.partial = (counts.partial || 0) + 1;
if (status === "MISMATCH_CORRECTED") counts.mismatches = (counts.mismatches || 0) + 1;
m.repairedInputs = {
version: BB_INPUT_REPAIR_VERSION,
at: new Date().toISOString(),
asOfMs: capturedAtMs,
window: BB_INPUT_REPAIR_WINDOW,
period: period,
availabilityRule: "final available = scheduled start + 3.5h completion bound, strictly before the prediction capture time",
teamA: {
key: identity.teamA,
n: tA.n,
status: tA.status,
gameIds: (tA.games || []).map(g => String(g.id)),
scored: tA.scored,
allowed: tA.allowed
},
teamB: {
key: identity.teamB,
n: tB.n,
status: tB.status,
gameIds: (tB.games || []).map(g => String(g.id)),
scored: tB.scored,
allowed: tB.allowed
},
complete: complete,
quality: complete ? "COMPLETE_LAST10" : "PARTIAL",
storedComparison: ds.length ? {
teamADelta: dA == null ? null : +dA.toFixed(2),
teamBDelta: dB == null ? null : +dB.toFixed(2),
teamAAllowedDelta: dAA == null ? null : +dAA.toFixed(2),
teamBAllowedDelta: dBA == null ? null : +dBA.toFixed(2),
compared: "team A and team B: stored points made and let in vs the rebuilt ones (first five)"
} : null,
status: status,
source: source
};
return "REPAIRED";
}
function bbIRMemoryMatchFor(batch, F) {
try {
if (!batch || !F || F.deferred || !Array.isArray(F.games) || !F.games.length) return null;
const wantA = bbALNormalizeName(batch.teamAName || ""), wantB = bbALNormalizeName(batch.teamBName || "");
if (!wantA || !wantB) return null;
const glg = String(bbIRNormLg(batch.league)).toLowerCase();
const expected = String(typeof bbALBatchCompetitionId === "function" ? bbALBatchCompetitionId(batch) || "" : "");
const cap = Number(batch.capturedAtMs), ko = Number(batch.eventDateMs);
const koKnown = Number.isFinite(ko) && ko > 0;
const anchor = koKnown ? ko : cap;
if (!Number.isFinite(anchor) || anchor <= 0) return null;
const tLo = anchor - (koKnown ? 3 : 2) * 36e5, tHi = anchor + (koKnown ? 3 : 36) * 36e5;
const cands = [];
F.games.forEach(g => {
if (!g || !g.c || !g.c.ft || !Number.isFinite(Number(g.c.ft[0])) || !Number.isFinite(Number(g.c.ft[1]))) return;
if (!(Number(g.t) >= tLo && Number(g.t) <= tHi)) return;
const gut = String(g.ut || "").toLowerCase();
if (glg && gut && gut !== glg) return;
cands.push(g);
});
if (!cands.length) return null;
let use = null, matchedBy = null;
/* the competition alone is no proof: both names must fit */
const names = g => {
const hn = bbALNormalizeName(F.teamNames && F.teamNames[g.h] || ""), an = bbALNormalizeName(F.teamNames && F.teamNames[g.a] || "");
if (!hn || !an) return false;
return hn === wantA && an === wantB || hn === wantB && an === wantA;
};
const strong = expected ? cands.filter(g => g.competitionId != null && String(g.competitionId) === expected && names(g)) : [];
if (strong.length === 1) {
use = strong[0];
matchedBy = "competitionId";
} else {
const byName = cands.filter(names);
if (byName.length === 1) {
use = byName[0];
matchedBy = "name-pair";
}
}
if (!use) return null;
if (expected && use.competitionId != null && String(use.competitionId) !== expected && String(use.competitionId) !== "UNVERIFIED") return null;
return {
game: use,
matchedBy: matchedBy
};
} catch (_eMM) {
return null;
}
}
function bbIRRecoverProvenance(batch, F, counts) {
try {
if (batch && batch.eventDateRecovered && !(Number(batch.eventDateRecovered.ms) > 0)) { delete batch.eventDateRecovered; delete batch.roleARecovered; }
if (!batch) return false;
counts = counts && typeof counts === "object" ? counts : {};
let dirty = false;
const mt = bbIRMemoryMatchFor(batch, F);
if (mt && mt.game) {
const g = mt.game;
if (!batch.roleARecovered && ![ "home", "away" ].includes(String(batch.roleA || ""))) {
const hn = bbALNormalizeName(F.teamNames && F.teamNames[g.h] || ""), an = bbALNormalizeName(F.teamNames && F.teamNames[g.a] || "");
const wantA = bbALNormalizeName(batch.teamAName || "");
if (wantA && hn && hn === wantA) {
batch.roleA = "home";
dirty = true;
} else if (wantA && an && an === wantA) {
batch.roleA = "away";
dirty = true;
}
if (dirty) {
batch.roleARecovered = {
role: batch.roleA,
matchedBy: mt.matchedBy,
gameId: String(g.id || ""),
at: new Date().toISOString(),
version: 1
};
counts.rolesRecovered = (counts.rolesRecovered || 0) + 1;
}
}
if (!batch.eventDateRecovered && !(Number(batch.eventDateMs) > 0)) {
batch.eventDateMs = Number(g.t);
batch.eventDateRecovered = {
ms: Number(g.t),
matchedBy: mt.matchedBy,
gameId: String(g.id || ""),
at: new Date().toISOString(),
version: 1
};
counts.kickoffsRecovered = (counts.kickoffsRecovered || 0) + 1;
dirty = true;
}
}
return dirty;
} catch (_ePR) {
return false;
}
}
function bbInputRepairStatus() {
const st = bbIRLoadState();
return {
phase: st.phase || "idle",
cursor: st.cursor || 0,
counts: st.counts || {},
startedAt: st.startedAt || null,
finishedAt: st.finishedAt || null,
lastError: st.lastError || null,
repairVersion: BB_INPUT_REPAIR_VERSION
};
}
/* saves one repaired record; unsaved = the numbers that did not get saved, kept for the next run */
function bbIRSaver(unsaved, runState) {
return async b => {
let kept = false;
try { kept = !!await bbALSaveBatch(b); } catch (e) { runState.lastError = String(e && e.message || e); }
if (kept) unsaved.delete(String(b.id)); else unsaved.add(String(b.id));
return kept;
};
}
