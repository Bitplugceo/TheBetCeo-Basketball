/* PART of index.html. */
function ensureFreshBuild() {
try {
const seenBuild = localStorage.getItem(STANDALONE_BUILD_MARKER) || "";
if (seenBuild !== APP_BUILD_VERSION) localStorage.setItem(STANDALONE_BUILD_MARKER, APP_BUILD_VERSION);
} catch (err) {
console.error("[BB Engine] ensureFreshBuild failed", err);
}
return false;
}
function isTrackerStateMeaningfullyEmpty(state) {
if (!state) return true;
const active = Array.isArray(state.activePicks) ? state.activePicks.length : 0;
const archived = Array.isArray(state.archivedPicks) ? state.archivedPicks.length : 0;
return active === 0 && archived === 0;
}
