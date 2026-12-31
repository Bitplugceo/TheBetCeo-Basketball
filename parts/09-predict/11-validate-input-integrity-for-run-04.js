/* PART of index.html. */
const pickCell = document.createElement("td");
pickCell.textContent = labels[marketKey] || String(marketKey || "").toUpperCase();
row.appendChild(pickCell);
[ "Projection", "Edge", "Model Grade", "Prediction" ].forEach(label => {
const cell = document.createElement("td");
cell.textContent = "NaN";
row.appendChild(cell);
});
fragment.appendChild(row);
});
table.replaceChildren(fragment);
table.classList.add("bb-run-pending");
table.style.display = "table";
table.setAttribute("aria-busy", "true");
}
function bbRunProgressRow(table) {
if (!table || typeof table.querySelector !== "function") return;
const stale = table.querySelector("tr[data-bb-run-progress='1']");
if (stale && typeof stale.remove === "function") stale.remove();
}
async function bbRunYieldToBrowser(table, message, runId) {
if (runId != null && runId !== window.__bbRunSeq) return false;
if (runId != null) bbRunArmWatchdog(runId, message);
bbRunProgressRow(table, message);
const timing = window.__bbLastRunTiming;
const now = bbRunPaintClock();
if (timing && timing.runId === runId) {
if (timing.lastStageAt != null) timing.stages.push({
name: timing.currentStage || "previous",
durationMs: Math.max(0, now - timing.lastStageAt)
});
timing.currentStage = String(message || "stage");
timing.lastStageAt = now;
}
await new Promise(resolve => {
if (typeof MessageChannel === "function") {
try {
const ch = new MessageChannel;
ch.port1.onmessage = () => {
try {
ch.port1.close();
} catch (_c) {}
resolve();
};
ch.port2.postMessage(0);
} catch (_mc) {
setTimeout(resolve, 0);
}
} else setTimeout(resolve, 0);
});
return runId == null || runId === window.__bbRunSeq;
}
function bbQueueResultsAutoScroll(behavior) {
try {
const target = document.querySelector(".table-wrap") || document.getElementById("results");
if (!target) return;
const moveToResults = () => {
try {
target.scrollIntoView({
behavior: behavior || "smooth",
block: "start",
inline: "nearest"
});
} catch (_scrollOptionsError) {
try {
target.scrollIntoView(true);
} catch (_scrollFallbackError) {}
}
};
if (typeof requestAnimationFrame === "function") requestAnimationFrame(moveToResults); else setTimeout(moveToResults, 0);
} catch (_queueScrollError) {}
}
function bbRunShowProgress() {
try {
if (window.__bbRunNoteTimer) {
clearTimeout(window.__bbRunNoteTimer);
window.__bbRunNoteTimer = null;
}
const t = document.getElementById("results");
const league = document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value || typeof AppState !== "undefined" && AppState.context && AppState.context.data && AppState.context.data.league || "";
if (t) {
bbRunRenderNaNTable(t, league);
bbQueueResultsAutoScroll("smooth");
}
} catch (_e) {}
}
function bbRunHideProgress() {
try {
const _t = document.getElementById("results");
if (_t) { _t.removeAttribute("aria-busy"); _t.classList.remove("bb-run-pending"); }
if (window.__bbRunNoteTimer) {
clearTimeout(window.__bbRunNoteTimer);
window.__bbRunNoteTimer = null;
}
} catch (_e) {}
}
