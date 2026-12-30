/* PART of index.html. */
function copyTrackerData() {
let text = _trackerPanelCopyText("Engine Report");
if (!text) {
try {
text = JSON.stringify({
activePicks: g_trackerState.activePicks,
archivedPicks: g_trackerState.archivedPicks,
stats: g_trackerState.stats
}, null, 2);
} catch (_eTrk) {
text = "";
}
}
if (!text) {
_flashTrackerCopyBtn(false);
return;
}
copyTextToClipboard(text, _flashTrackerCopyBtn);
}
function copyConfigsData() {
let text = _trackerPanelCopyText("Self-Learning Engine");
if (!text) {
_flashTrackerCopyBtn(false);
return;
}
copyTextToClipboard(text, _flashTrackerCopyBtn);
}
