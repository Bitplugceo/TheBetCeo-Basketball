/* PART of index.html. */
function loadTrackedPicks() {
return Array.isArray(AppState.tracker.state.activePicks) ? AppState.tracker.state.activePicks : [];
}
function saveTrackedPicks(picksArray) {
AppState.tracker.state.activePicks = picksArray;
AppState.tracker.state.updatedAt = (new Date).toISOString();
bbArchiveScheduleTrackerBackup();
return saveTrackerStateToLocal();
}
async function addTrackedPicks(newPicks) {
if (!Array.isArray(newPicks) || !newPicks.length) {
renderTrackedPicks();
return false;
}
const current = loadTrackedPicks();
const archived = Array.isArray(g_trackerState.archivedPicks) ? g_trackerState.archivedPicks : [];
let changed = false;
const accepted = [];
newPicks.forEach(raw => {
const p = {
...ensureTrackedPickKeys(raw)
};
if (p.diagnostics) {
p.godsEyeMemory = {
netA: p.diagnostics.netA,
netB: p.diagnostics.netB,
aVol: p.diagnostics.aVol,
bVol: p.diagnostics.bVol,
edgePct: p.edgePct,
edgePctUnit: p.edgePctUnit || "percent",
grade: p.confidenceGrade,
sampleTier: p.diagnostics.ftSampleTier || p.diagnostics.sampleTier || null,
trap: p.diagnostics.trap || false,
hasH2H: p.diagnostics.ftHasH2H || false,
volatilityRatio: bbStrictFinite(p.volatilityRatio) ? Number(p.volatilityRatio) : bbStrictFinite(p.volatilityDiagnostic?.ratio) ? Number(p.volatilityDiagnostic.ratio) : null,
marketVolatilityRatio: bbStrictFinite(p.volatilityRatio) ? Number(p.volatilityRatio) : bbStrictFinite(p.volatilityDiagnostic?.ratio) ? Number(p.volatilityDiagnostic.ratio) : null,
possProjection: p.diagnostics.possProjection ?? null,
anchorPull: p.diagnostics.anchorPull ?? null,
league: p.league || null,
marketKey: p.marketKey || null,
winProbability: p.winProbability ?? null
};
delete p.diagnostics;
delete p.massacre;
delete p.trackerFeedback;
delete p.teamMemory;
}
if (!p.signature) p.signature = makeTrackedSignature(p);
bbArchiveFlagPreview(p);
if (p.isShadow) {
engineDebug("addTrackedPicks: shadow pick not saved (no-play or unmatched event)", {
market: p.marketKey,
eventId: p.eventId || null,
pick: p.originalPredictionText || p.predictionText || p.pick || null
});
return;
}
const prisonKey = makeTrackerActiveMergeKey(p);
const _sameSlot = x => {
const eid = String(p.eventId || ""), xe = String(x && x.eventId || "");
return !!eid && !/^manual/i.test(eid) && eid === xe && String(x.marketKey || "") === String(p.marketKey || "") && String(x.side || "").toLowerCase() === String(p.side || "").toLowerCase() && trackedLineSegment(x) === trackedLineSegment(p);
};
let exactIdx = current.findIndex(x => makeTrackerActiveMergeKey(x) === prisonKey);
if (exactIdx === -1) exactIdx = current.findIndex(_sameSlot);
if (exactIdx !== -1) {
const existing = current[exactIdx];
if ([ "win", "loss", "push" ].includes(String(existing.resultStatus || "").toLowerCase())) {
engineDebug("addTrackedPicks: settled pick holds slot, new pick not saved", {
market: p.marketKey,
eventId: p.eventId,
existing: existing.resultStatus
});
return;
}
const resolved = resolveTrackedPick(existing, p);
current[exactIdx] = ensureTrackedPickKeys(resolved);
accepted.push(current[exactIdx]);
changed = changed || current[exactIdx] !== existing;
return;
}
/* Design: one pick per game and market. The pick made first stays with its line; a later run at another line adds no second row (the learner keeps every prediction). */
if (window.bbOnePick && !/^manual/i.test(String(p.eventId || "")) && window.bbOnePick.firstPick([ p.eventId ], p.marketKey)) {
engineDebug("addTrackedPicks: the pick published first stays for this game and market", {
market: p.marketKey,
eventId: p.eventId,
line: p.line
});
return;
}
