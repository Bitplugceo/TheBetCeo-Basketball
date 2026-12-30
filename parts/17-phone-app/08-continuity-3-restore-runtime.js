/* PART of index.html. Inside bbPwaContinuityInstall, piece 3 of 3. */
function restoreResults(saved) {
if (!saved || typeof saved.html !== "string" || String(saved.ariaBusy) === "true") return;
var table = document.getElementById("results");
if (!table) return;
table.innerHTML = sanitizeResultsHtml(saved.html);
if (saved.className) table.className = String(saved.className).replace(/[^a-z0-9 _-]/gi, "");
table.style.display = saved.visible ? "table" : "none";
if (saved.ariaBusy == null) table.removeAttribute("aria-busy"); else table.setAttribute("aria-busy", String(saved.ariaBusy));
(Array.isArray(saved.details) ? saved.details : []).forEach(function(x) {
var ds = table.querySelectorAll("details"), el = ds[Number(x.index)];
if (el) el.open = !!x.open;
});
if (table.dataset.bbPwaDelegated !== "1") {
table.addEventListener("click", function(event) {
var target = event.target && event.target.closest ? event.target.closest("td.pred-noplay span, td.pred-noplay summary, td.pred-noplay [data-bb-toggle-details]") : null;
if (!target) return;
var cell = target.closest("td.pred-noplay");
var details = cell && cell.querySelector("details");
if (details) {
event.preventDefault();
details.open = !details.open;
}
});
table.dataset.bbPwaDelegated = "1";
}
}
function restoreRuntime(runtime) {
if (!runtime || typeof runtime !== "object") return;
try {
if (typeof AppState !== "undefined") {
if (runtime.massacreFetchContext) AppState.context.data = runtime.massacreFetchContext; else if (runtime.contextData) AppState.context.data = runtime.contextData;
if (runtime.selection && AppState.selection) {
if (runtime.selection.teamAId != null) AppState.selection.teamAId = runtime.selection.teamAId;
if (runtime.selection.teamBId != null) AppState.selection.teamBId = runtime.selection.teamBId;
if (runtime.selection.lastFetchedA != null) AppState.selection.lastFetchedA = runtime.selection.lastFetchedA;
if (runtime.selection.lastFetchedB != null) AppState.selection.lastFetchedB = runtime.selection.lastFetchedB;
if (runtime.selection.activeDrop != null) AppState.selection.activeDrop = runtime.selection.activeDrop;
}
if (runtime.fetchMeta && AppState.fetchMeta) {
AppState.fetchMeta.A = runtime.fetchMeta.A || AppState.fetchMeta.A;
AppState.fetchMeta.B = runtime.fetchMeta.B || AppState.fetchMeta.B;
}
if (runtime.injuries && AppState.injuries) {
AppState.injuries.A = runtime.injuries.A || AppState.injuries.A;
AppState.injuries.B = runtime.injuries.B || AppState.injuries.B;
}
if (runtime.alert && AppState.ui) {
AppState.ui.alertNeedsReview = !!runtime.alert.needsReview;
AppState.ui.alertLastLine = runtime.alert.lastLine || "";
}
}
} catch (_appStateRestore) {}
try {
if (runtime.selectedTeamIds && typeof selectedTeamIds !== "undefined") selectedTeamIds = runtime.selectedTeamIds;
} catch (_e) {}
try {
if (runtime.lastFetchedTeams && typeof g_lastFetchedTeams !== "undefined") g_lastFetchedTeams = runtime.lastFetchedTeams;
} catch (_e) {}
try {
if (runtime.fetchMetaLexical && typeof g_fetchMeta !== "undefined") g_fetchMeta = runtime.fetchMetaLexical;
} catch (_e) {}
try {
if (runtime.injA && typeof g_injA !== "undefined") g_injA = runtime.injA;
if (runtime.injB && typeof g_injB !== "undefined") g_injB = runtime.injB;
} catch (_e) {}
try {
if (runtime.massacreFetchContext && typeof g_massacreFetchContext !== "undefined") {
g_massacreFetchContext = runtime.massacreFetchContext;
if (typeof AppState !== "undefined") AppState.context.data = runtime.massacreFetchContext;
}
} catch (_e) {}
try {
if (runtime.activeDropTeam !== undefined && typeof activeDropTeam !== "undefined") activeDropTeam = runtime.activeDropTeam;
} catch (_e) {}
try {
if (runtime.engineAlert) {
if (typeof g_engineAlertNeedsReview !== "undefined") g_engineAlertNeedsReview = !!runtime.engineAlert.needsReview;
if (typeof g_engineAlertLastLine !== "undefined") g_engineAlertLastLine = runtime.engineAlert.lastLine || "";
}
} catch (_e) {}
try {
if (runtime.fetchInputErrors && typeof g_fetchInputErrors !== "undefined") g_fetchInputErrors = runtime.fetchInputErrors;
if (runtime.fetchAuditIssues && typeof g_fetchAuditIssues !== "undefined") g_fetchAuditIssues = runtime.fetchAuditIssues;
} catch (_e) {}
WORK_GLOBALS.forEach(function(key) {
try {
if (key in runtime) window[key] = runtime[key];
} catch (_e) {}
});
if (runtime.__bbNcaaCurrentTeams) window.__bbNcaaCurrentTeams = runtime.__bbNcaaCurrentTeams;
if ((!window.__bbNcaaCurrentTeams || window.__bbNcaaCurrentTeams.verified !== true) && runtime.__bbNcaaPairLite && runtime.__bbNcaaPairLite.verified === true) window.__bbNcaaCurrentTeams = runtime.__bbNcaaPairLite;
if (window.__bbNcaaCurrentTeams && window.__bbNcaaCurrentTeams.verified && window.__bbNcaaCurrentTeams.pairCompetitionId) {
window.__bbResolvedCompetitionId = window.__bbNcaaCurrentTeams.pairCompetitionId;
}
}
function restoreNow(state) {
if (!state || state.version !== 1 && state.version !== VERSION) return false;
restoring = true;
try {
pendingSelects = [];
(Array.isArray(state.controls) ? state.controls : []).forEach(function(saved) {
if (!saved) return;
if (!applyControl(saved)) pendingSelects.push(saved);
});
restoreSections(state.sections || state.details);
restoreRuntime(state.runtime || null);
restoreResults(state.results);
if (Number.isFinite(Number(state.scrollY))) {
var sx = Number(state.scrollX) || 0, sy = Math.max(0, Number(state.scrollY) || 0);
requestAnimationFrame(function() {
try {
window.scrollTo(sx, sy);
} catch (_e) {}
});
}
} catch (_restoreError) {
try {
console.warn("[BB PWA] workspace restore failed", _restoreError);
} catch (_e) {}
} finally {
restoring = false;
}
try {
lastStateText = safeStringify(state).replace(/,"savedAt":\d+/, "");
} catch (_e) {}
return true;
}
function loadLatestState() {
return idbGet().then(function(indexed) {
var local = null, old = null;
try {
local = safeParse(localStorage.getItem(LS_KEY));
old = safeParse(localStorage.getItem(LEGACY_KEY));
} catch (_e) {}
var candidates = [ indexed, local, old ].filter(function(x) {
return x && (x.version === VERSION || x.version === 1);
});
candidates.sort(function(a, b) {
var at = Number(a.savedAt) || 0, bt = Number(b.savedAt) || 0;
if (at !== bt) return bt - at;
return Number(b.version || 0) - Number(a.version || 0);
});
var best = candidates[0] || null;
if (best && best.mark && !best.results && indexed && indexed.results && screenMark(indexed) === best.mark) best = Object.assign({}, best, { results: indexed.results, runtime: indexed.runtime });
return best;
});
}
function retryPendingSelects() {
if (!pendingSelects.length) return;
var next = [];
pendingSelects.forEach(function(saved) {
if (!applyControl(saved)) next.push(saved);
});
pendingSelects = next;
if (!pendingSelects.length && selectObserver) {
try {
selectObserver.disconnect();
} catch (_e) {}
selectObserver = null;
}
}
function boot() {
var markUserInteraction = function() {
userInteracted = true;
startupState = null;
};
document.addEventListener("pointerdown", markUserInteraction, {
once: true,
capture: true
});
document.addEventListener("keydown", markUserInteraction, {
once: true,
capture: true
});
document.addEventListener("wheel", markUserInteraction, {
once: true,
capture: true,
passive: true
});
document.addEventListener("touchstart", markUserInteraction, {
once: true,
capture: true,
passive: true
});
loadLatestState().then(function(state) {
startupState = state || null;
if (state && !userInteracted) restoreNow(state);
if (pendingSelects.length && document.body && typeof MutationObserver === "function") {
selectObserver = new MutationObserver(retryPendingSelects);
selectObserver.observe(document.body, {
childList: true,
subtree: true
});
setTimeout(function() {
if (selectObserver) {
try {
selectObserver.disconnect();
} catch (_e) {}
selectObserver = null;
}
}, 15e3);
}
document.addEventListener("input", scheduleSave, true);
document.addEventListener("change", scheduleSave, true);
document.addEventListener("toggle", scheduleSave, true);
document.addEventListener("click", scheduleSave, true);
window.addEventListener("scroll", scheduleSave, {
passive: true
});
document.addEventListener("visibilitychange", function() {
if (document.visibilityState === "hidden") saveNow();
});
window.addEventListener("pagehide", saveNow);
window.addEventListener("freeze", saveNow);
var table = document.getElementById("results");
if (table && typeof MutationObserver === "function") {
resultObserver = new MutationObserver(scheduleSave);
resultObserver.observe(table, {
childList: true,
subtree: true,
characterData: true,
attributes: true,
attributeFilter: [ "style", "class", "title", "open", "aria-busy" ]
});
}
var sectionsRoot = document.querySelector(".wrapper") || document.body;
if (sectionsRoot && typeof MutationObserver === "function") {
var sectionObserver = new MutationObserver(scheduleSave);
sectionObserver.observe(sectionsRoot, {
attributes: true,
subtree: true,
attributeFilter: [ "class", "open", "aria-expanded" ]
});
}
[ 1400, 3600, 6800 ].forEach(function(delay) {
startupTimers.push(setTimeout(function() {
if (startupState && !userInteracted) restoreNow(startupState);
}, delay));
});
setTimeout(function() {
startupState = null;
saveNow();
}, 7600);
setInterval(function() {
if (restoring || document.hidden || saveTimer) return;
if (Date.now() - (Number(window.__bbLastInteract) || 0) < 2e3) return;
var fp = "";
try {
fp = quickFingerprint();
} catch (_q) {
fp = String(Math.random());
}
if (!dirty && fp === lastFp) return;
scheduleSave();
}, 6e3);
}).catch(function() {
document.addEventListener("input", scheduleSave, true);
document.addEventListener("change", scheduleSave, true);
window.addEventListener("pagehide", saveNow);
});
}
window.bbPwaDropPendingState = function() {
startupState = null;
pendingSelects = [];
userInteracted = true;
if (selectObserver) {
try {
selectObserver.disconnect();
} catch (_e) {}
selectObserver = null;
}
try {
if (saveTimer) {
clearTimeout(saveTimer);
saveTimer = null;
}
} catch (_e) {}
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, {
once: true
}); else boot();
})();
