/* PART of index.html. */
function bbWipeMatchState(reason) {
window.__bbMatchGen = (window.__bbMatchGen || 0) + 1;
try {
if (g_activeFetchController) {
g_activeFetchController.abort();
g_activeFetchController = null;
}
} catch (_e) {}
window.__espnCoreFetchGen = (window.__espnCoreFetchGen || 0) + 1;
if (window.__engineRunInProgress) {
window.__bbRunSeq = (window.__bbRunSeq || 0) + 1;
window.__engineRunInProgress = false;
const _rb = document.getElementById("runBtn");
if (_rb) _rb.disabled = false;
}
try {
unlockFetchBtn();
} catch (_e) {}
[ "teamAName", "teamBName", "ftMarket", "h1Market", "h2Market", "teamAQ1Market", "teamBQ1Market", "teamAMarket", "teamBMarket", "h1TeamAMarket", "h1TeamBMarket", "hqMarket", "lqMarket", "q1Market", "q2Market", "q3Market", "q4Market", "hcpMarket", "minutesOverrideA", "minutesOverrideB" ].forEach(id => {
const el = document.getElementById(id);
if (el) {
el.value = "";
el.style.borderColor = "";
}
});
try {
clearSideFields("A");
clearSideFields("B");
} catch (_e) {}
try {
clearH2HFields();
if (window.bbRelabelH2H) window.bbRelabelH2H();
} catch (_e) {}
[ "aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag", "aIntegrityTag", "bIntegrityTag" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = "none";
});
try {
closeDrop("dropA");
closeDrop("dropB");
} catch (_e) {}
selectedTeamIds = {
A: null,
B: null
};
g_lastFetchedTeams = {
A: "",
B: ""
};
g_fetchMeta = defaultFetchMeta();
AppState.context.data = defaultMassacreFetchContext();
AppState.injuries.A = defaultInjuryMeta();
AppState.injuries.B = defaultInjuryMeta();
try {
g_injA = defaultInjuryMeta();
g_injB = defaultInjuryMeta();
} catch (_e) {}
try {
hideInjuryBox("A");
hideInjuryBox("B");
} catch (_e) {}
try {
_schedCache.clear();
_summaryCache.clear();
} catch (_e) {}
try {
_bbRdInflight.forEach((v, k) => {
if (v && v.__bbSig && v.__bbSig.aborted) _bbRdInflight.delete(k);
});
} catch (_e) {}
try {
_proxyFetchCache.forEach((v, k) => {
if (!bbRdCacheable(k, v && v.data)) _proxyFetchCache.delete(k);
});
} catch (_e) {}
window.__seriesDateCache = {};
window.__bbCrossLeague = null;
window.__lastRunParsed = null;
window.__lastRunFinalPicks = null;
window.__lastRunFinalLines = null;
window.__lastRunLeague = null;
window.__lastRunFixtureMeta = null;
try {
acknowledgeGlobalEngineAlert();
} catch (_e) {}
try {
setFetchAuditIssues([]);
} catch (_e) {}
setStatusText("", "");
resetResultsTable();
const _dash = document.getElementById("syndicateDashboard");
if (_dash) _dash.remove();
try {
if (typeof applyLast5SeriesAlert === "function") applyLast5SeriesAlert();
} catch (_e) {}
try {
validateFetchSection();
} catch (_e) {}
/* and the age of its lines */ bbAutoSnapText = "";
const _bm = document.getElementById("marketAutoStatus");
if (_bm) {
_bm.textContent = "";
_bm.style.color = "";
}
try {
const _snap = /league/.test(String(reason || "")) ? window.__bbLabelInit : window.__bbLabelLeague || window.__bbLabelInit;
bbLabelRestore(_snap);
} catch (_e) {}
try {
if (window.bbLeaguePicker && typeof window.bbLeaguePicker.refresh === "function") window.bbLeaguePicker.refresh();
} catch (_e) {}
try {
if (typeof AppState !== "undefined" && AppState.ui && !ownAlarm()) AppState.ui.alertNeedsReview = false;
if (typeof renderHeaderErrorState === "function") renderHeaderErrorState();
} catch (_e) {}
try {
engineDebug("match state wiped", {
reason: reason || "",
gen: window.__bbMatchGen
});
} catch (_e) {}
return window.__bbMatchGen;
}
