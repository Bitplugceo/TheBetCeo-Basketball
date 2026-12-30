/* PART of index.html. */
/* early: the boxes are filled; the run unpacks once more for itself */
function bbCtxCarryRestore(early) {
try {
const fa = window.__bbFastApplied, c = window.__bbCtxCarry;
if (!fa || !c || !c.data || window.__bbCtxCarryUsedFor === fa.at) return false;
if (!(Math.abs(Number(fa.snapshotAt) - Number(c.at)) < 5 * 6e4)) return false;
if (!early) window.__bbCtxCarryUsedFor = fa.at;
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
return bbRunFresh();
});
g_bbRunQueued = q;
window.__bbLastRunAttempt = { at: Date.now(), status: "queued_until_inputs_arrive", fetchBusy: Number(window.__bbFetchBusy) || 0 };
bbRunShowProgress();
return q.promise;
}
function bbRunReleaseQueued() {
if (g_bbRunQueued && !(window.__bbFetchBusy > 0)) g_bbRunQueued.go(true);
}
/* Owner's order of 30 Dec 2026: Run reads only the lines of now and predicts again with the statistics that stand there. A line typed by hand stays. */
const BB_LINES_NEW_MS = 6e4;
let g_bbLinesReading = null;
function bbLineBoxes() { return Array.from(document.querySelectorAll('input[id$="Market"]')).filter(el => el.dataset.bbAutoFill && String(el.value || "").trim()); }
function bbLinesAt() { const m = window.__bbAutoFillMeta || {}, at = bbLineBoxes().map(el => Number((m[el.id] || {}).at) || 0); return at.length ? Math.min(...at) : null; }
function bbRunFresh() {
if (g_bbLinesReading) return g_bbLinesReading;
if (window.__bbViewRunP) return window.__bbViewRunP.then(bbRunFresh);
const at = bbLinesAt();
if (window.__engineRunInProgress || window.__bbFetchBusy > 0 || at === null || Date.now() - at < BB_LINES_NEW_MS || typeof bbAutoFetchLines !== "function") return runEngine();
bbRunShowProgress();
return g_bbLinesReading = bbReadNewLines(at).then(same => { g_bbLinesReading = null; if (same) return runEngine(); bbRunHideProgress(); }, e => { g_bbLinesReading = null; bbRunHideProgress(); throw e; });
}
async function bbReadNewLines(at) {
const gen = Number(window.__bbMatchGen || 0), meta = window.__bbAutoFillMeta || {}, old = bbLineBoxes().map(el => ({ el: el, v: el.value, src: el.dataset.bbAutoFill, m: meta[el.id] }));
old.forEach(o => { o.el.value = ""; delete o.el.dataset.bbAutoFill; });
const out = await bbAutoFetchLines();
if (Number(window.__bbMatchGen || 0) !== gen) return false;
const clock = t => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
if (out && out.ok) { if (/could not be read/.test(document.getElementById("fetchStatus")?.textContent || "") && window.bbFastRepredict) window.bbFastRepredict.tell(); return true; }
old.forEach(o => { if (String(o.el.value || "").trim()) return; o.el.value = o.v; o.el.dataset.bbAutoFill = o.src; if (o.m) meta[o.el.id] = o.m; });
setStatusHTML("The newest lines could not be read just now. This is on the lines of " + clock(at) + ".", "err");
return true;
}
/* A chosen match that is predicted already: its table comes by itself, as if Run was pressed. It only shows what is known: no pick is saved and the learner writes nothing. */
async function bbShowPredicted(gen) {
const same = () => Number(window.__bbMatchGen || 0) === gen && window.__bbRanGen !== gen && !g_bbRunQueued && !g_bbLinesReading;
if (window.__bbShadowRun === true || window.__bbAutoParlayRunning === true || !window.bbFastRepredict || !window.bbFastRepredict.predicted(document.getElementById("fixtureSelect")?.value)) return;
for (let i = 0; i < 100 && window.__engineRunInProgress && same(); i++) await new Promise(r => setTimeout(r, 100));
if (!same() || window.__engineRunInProgress || window.__bbFetchBusy > 0 || bbLinesAt() === null || !["aFTScored", "bFTScored"].every(id => String(document.getElementById(id)?.value || "").trim())) return;
window.__bbViewRun = true;
window.__bbViewRunP = Promise.resolve(runEngine()).catch(() => {}).then(() => { window.__bbViewRun = false; window.__bbViewRunP = null; });
return window.__bbViewRunP;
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
window.__bbRanGen = Number(window.__bbMatchGen || 0);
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
try { if (window.bbSpecials && !window.bbSpecials.state.file) await Promise.race([ window.bbSpecials.pull(false), new Promise(resolve => setTimeout(resolve, 8e3)) ]); } catch (_specialsWaitError) {}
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
