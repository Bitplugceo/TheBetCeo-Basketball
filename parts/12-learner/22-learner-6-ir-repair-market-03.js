/* PART of index.html. Inside installBBAutonomousLearner, piece 6 of 26. */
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
