/* PART of index.html. Inside installBBAutonomousLearner, piece 6 of 26. */
const complete = tA.n >= BB_INPUT_REPAIR_WINDOW && tB.n >= BB_INPUT_REPAIR_WINDOW;
counts.marketsRepaired = (counts.marketsRepaired || 0) + 1;
if (complete) counts.complete5 = (counts.complete5 || 0) + 1; else counts.partial = (counts.partial || 0) + 1;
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
quality: complete ? "COMPLETE_LAST5" : "PARTIAL",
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
