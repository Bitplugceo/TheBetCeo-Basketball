/* PART of index.html. */
function bbCtxCarryRestore() {
try {
const fa = window.__bbFastApplied, c = window.__bbCtxCarry;
if (!fa || !c || !c.data || window.__bbCtxCarryUsedFor === fa.at) return false;
if (!(Math.abs(Number(fa.snapshotAt) - Number(c.at)) < 5 * 6e4)) return false;
window.__bbCtxCarryUsedFor = fa.at;
const data = bbCtxCarryUnpack(c.data);
if (!data || typeof data !== "object" || !data.A || !data.B || typeof AppState === "undefined" || !AppState.context) return false;
AppState.context.data = data;
return true;
} catch (_eCarry) {
return false;
}
}
window.bbCtxCarryRestore = bbCtxCarryRestore;
/* Design: Run is accepted while the stats are still arriving. It starts by itself the moment they land, and is dropped
   if another game is opened first. It never calculates on half-loaded inputs. */
let g_bbRunQueued = null;
function bbRunWhenInputsArrive() {
const gen = Number(window.__bbMatchGen || 0);
if (g_bbRunQueued && g_bbRunQueued.gen === gen) return g_bbRunQueued.promise;
if (g_bbRunQueued) g_bbRunQueued.go(false);
const q = { gen: gen, go: null, promise: null };
q.promise = new Promise(resolve => { q.go = resolve; }).then(ok => {
if (g_bbRunQueued === q) g_bbRunQueued = null;
if (!ok || Number(window.__bbMatchGen || 0) !== gen) { if (!g_bbRunQueued && !window.__engineRunInProgress) bbRunHideProgress(); return false; }
return runEngine();
});
g_bbRunQueued = q;
window.__bbLastRunAttempt = { at: Date.now(), status: "queued_until_inputs_arrive", fetchBusy: Number(window.__bbFetchBusy) || 0 };
bbRunShowProgress();
return q.promise;
}
function bbRunReleaseQueued() {
if (g_bbRunQueued && !(window.__bbFetchBusy > 0)) g_bbRunQueued.go(true);
}
async function runEngine() {
if (window.__engineRunInProgress) return;
try {
bbCtxCarryRestore();
} catch (_eCarryRun) {}
bbRunShowProgress();
if (window.__bbFetchBusy > 0) {
return bbRunWhenInputsArrive();
}
try {
bbApplyNcaaMen2HRestrictions(document.getElementById("leagueSelect")?.value || "");
} catch (_ncaamUiGuard) {}
if (window.__engineRunInProgress) {
try {
engineDebug("runEngine: re-entry refused — a run is already in progress");
} catch (_re) {}
return;
}
window.__engineRunInProgress = true;
const _bbRunId = window.__bbRunSeq = (window.__bbRunSeq || 0) + 1;
window.__bbEvRunForm = window.__bbEvRunRate = null;
const _bbRunStartedAt = bbRunPaintClock();
window.__bbLastRunTiming = {
runId: _bbRunId,
startedAt: _bbRunStartedAt,
lastStageAt: _bbRunStartedAt,
currentStage: "Run clicked",
stages: [],
status: "running"
};
let _bbRunSnapshot = null;
try {
_bbRunSnapshot = bbCaptureRunInputSnapshot(_bbRunId);
} catch (_snapshotErr) {
engineDebug("Run snapshot capture failed; using synchronous fallback extraction", String(_snapshotErr && _snapshotErr.message || _snapshotErr));
}
try {
await new Promise(resolve => {
if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => setTimeout(resolve, 0));
setTimeout(resolve, 60);
});
} catch (_paintYieldError) {}
/* the league averages of the server's file: at hand after the first start, else at most 8 seconds */
try { if (window.bbTeamRatings && window.bbTeamRatings.ready) await window.bbTeamRatings.ready(); } catch (_baseWaitError) {}
try { window.__bbAbsence = await bbRunAbsence(); } catch (_absenceError) { window.__bbAbsence = null; }
/* the learner's records say which league or market is on hold: a run waits for them, at most 8 seconds (the phone's storage gives up after 7) */
try { if (typeof window.bbALGetState === "function" && (window.bbALGetState() || {}).dbStatus === "opening") await Promise.race([ bbALInit(), new Promise(resolve => setTimeout(resolve, 8e3)) ]); } catch (_learnerWaitError) {}
try {
return await bbRunEngineImpl(_bbRunId, _bbRunSnapshot);
} finally {
if (_bbRunId === window.__bbRunSeq) {
window.__engineRunInProgress = false;
if (window.__bbLastRunTiming && window.__bbLastRunTiming.runId === _bbRunId) {
window.__bbLastRunTiming.totalRunMs = Math.max(0, bbRunPaintClock() - _bbRunStartedAt);
window.__bbLastRunTiming.status = "finished";
engineDebug("Run timing", window.__bbLastRunTiming);
}
try {
const _rb = document.getElementById("runBtn");
if (_rb) _rb.disabled = false;
} catch (_rbErr) {}
bbRunHideProgress();
}
}
}
/* Design: The new absences of both teams, in points on the total and on the margin, as the server measured them for this game (shared/absences.js). They are kept with the inputs of the
   prediction, so a saved prediction that is played again in the next half hour gives the same numbers; later the newest list counts. */
async function bbRunAbsence() {
const o = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null, event = String(o && o.value || ""), old = window.__bbAbsence, fast = window.__bbFastApplied;
if (event && old && old.event === event && fast && String(fast.eventId || "") === event && Date.now() - Number(fast.at) < 30 * 6e4) return old;
const out = { event: event, known: false, t: 0, d: 0 };
if (!event || !window.engineAbsences) return out;
await window.engineAbsences.ready(4000);
const m = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {}, d = o && o.dataset || {}, when = m.eventDate || d.eventDate;
const hit = window.engineAbsences.find({ event: d.srMatchId || m.eventId || event, a: selectedTeamIds.A, b: selectedTeamIds.B, start: typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(when) : Date.parse(when) });
return hit ? Object.assign(out, { known: true, t: hit.t, d: hit.d, at: hit.at }) : out;
}
/* Design: the points of this run for team A and team B, on top of the finished numbers, as they were measured; half of them in each half, and the quarters follow. The learner replays the same
   saved inputs. null when there is nothing to add */
function bbAbsencePoints(share) {
const m = window.__bbAbsence;
return m && m.known && bbStrictFinite(m.t) && bbStrictFinite(m.d) && (m.t || m.d) ? [ share * (m.t + m.d) / 2, share * (m.t - m.d) / 2 ] : null;
}
