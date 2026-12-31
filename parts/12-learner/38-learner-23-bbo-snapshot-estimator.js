/* PART of index.html. Inside installBBAutonomousLearner, piece 23 of 26. */
async function bbALForceTrain(options) {
const quiet = !!(options && options.quiet);
try {
const trainingSkipped = g_bbAL.mode === "OFF";
const training = trainingSkipped ? null : await bbALTrainAll(true);
g_bbAL.lastNotice = trainingSkipped ? "Standard learning was skipped because learner mode is OFF." : "Manual validation pass finished.";
bbALSaveMeta();
bbALNotify();
return {
ok: true,
training: training || g_bbAL.lastTrainingSummary || null,
trainingSkipped: trainingSkipped,
learnerMode: g_bbAL.mode
};
} catch (e) {
const message = String(e && e.message || e);
g_bbAL.lastNotice = "Validation pass failed: " + message;
bbALSaveMeta();
bbALNotify();
if (!quiet) alert("Validation pass failed: " + message);
return {
ok: false,
error: message
};
}
}
function bbRenderLearnerPage() {
return bbALRenderPage();
}
function bbLiveChangeCount() {
const api = window.bbEvPromotions;
if (!api || typeof api.liveEntries !== "function") return "changes live in your picks: not known";
const n = typeof api.killed === "function" && api.killed() ? 0 : (api.liveEntries() || []).filter(e => e && (e.state === "CANARY" || e.state === "CHAMPION" || e.champion || e.challenger)).length;
return "changes live in your picks: " + n + " (from the evidence report)";
}
function bbRenderLearnerSection() {
const s = bbALBuildInsights();
return '<div class="bbal"><div class="bbal-card"><div class="bbal-card-head"><div><div class="bbal-card-title">Autonomous Learning Core</div><div class="bbal-card-sub">' + "Source: the learner on this phone, tests only · " + bbLiveChangeCount() + " · " + bbALEscape(g_bbAL.mode) + " · " + s.markets + " markets archived · " + s.settled + " graded/observed · " + s.changes + " changes logged</div></div>" + bbALRenderStatusPill() + '</div><div class="bbal-card-body"><button class="primary" onclick="bbALOpenConfigPage()">Open learning dashboard</button> <button onclick="bbALExport()">Export brain</button></div></div></div>';
}
function bbALOpenConfigPage() {
try {
if (typeof setTrackerModalView === "function") setTrackerModalView("configs"); else if (typeof renderConfigsPanel === "function") renderConfigsPanel();
} catch (_e) {}
}
const bbALOriginalGetLeagueEdgePointThreshold = typeof window.getLeagueEdgePointThreshold === "function" ? window.getLeagueEdgePointThreshold : typeof getLeagueEdgePointThreshold === "function" ? getLeagueEdgePointThreshold : null;
if (bbALOriginalGetLeagueEdgePointThreshold) {
window.getLeagueEdgePointThreshold = function(league, marketKey) {
return Number(bbALOriginalGetLeagueEdgePointThreshold.apply(this, arguments));
};
}
const bbALOriginalApplyBBMarketGate = typeof window.applyBBMarketGate === "function" ? window.applyBBMarketGate : null;
if (bbALOriginalApplyBBMarketGate) {
window.applyBBMarketGate = function(picks, rawInputs, league, parsed) {
try {
bbALApplyProjectionCorrections(picks, league, typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null);
} catch (e) {
try {
if (typeof engineDebug === "function") engineDebug("BBAL: pre-gate correction failed", {
error: String(e && e.message || e)
});
} catch (_e) {}
}
return bbALOriginalApplyBBMarketGate.apply(this, arguments);
};
}
const bbALOriginalBuildResultRows = typeof window.buildResultRows === "function" ? window.buildResultRows : null;
if (bbALOriginalBuildResultRows) {
window.buildResultRows = function(args) {
try {
bbALCapturePredictionBatch(args);
} catch (_e) {}
return bbALOriginalBuildResultRows.apply(this, arguments);
};
}
const bbALOriginalSettlePending = typeof window.settlePendingPicksFromCompetition === "function" ? window.settlePendingPicksFromCompetition : null;
if (bbALOriginalSettlePending) {
window.settlePendingPicksFromCompetition = function(eventId, competition, gameFinal) {
try {
bbALSettleFromCompetition(eventId, competition, !!gameFinal);
} catch (_e) {}
return bbALOriginalSettlePending.apply(this, arguments);
};
}
