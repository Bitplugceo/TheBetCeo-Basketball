/* PART of index.html. */
function applySystemTheme() {
try {
const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
document.body.classList.toggle("dark-mode", !!prefersDark);
} catch (_e) {}
}
(function applySavedTheme() {
applySystemTheme();
try {
if (window.matchMedia) {
const mq = window.matchMedia("(prefers-color-scheme: dark)");
if (mq.addEventListener) {
mq.addEventListener("change", applySystemTheme);
} else if (mq.addListener) {
mq.addListener(applySystemTheme);
}
}
} catch (_e2) {}
try {
localStorage.removeItem("theme");
} catch (_e3) {
if (typeof reportSoftFailure === "function") reportSoftFailure("localStorage", _e3);
}
})();
document.addEventListener("DOMContentLoaded", () => {
if (ensureFreshBuild()) return;
makeSectionsCollapsible();
try {
updateEnginePerformanceScore();
} catch (_pe) {
engineDebug("updateEnginePerformanceScore failed (DOMContentLoaded)", {
error: _pe?.message || String(_pe)
});
}
const headerErrorBtn = document.getElementById("headerErrorBtn");
if (headerErrorBtn) {
headerErrorBtn.style.display = "none";
headerErrorBtn.classList.remove("active");
}
const trackerToggleBtn = document.getElementById("trackerToggleBtn");
if (trackerToggleBtn) trackerToggleBtn.addEventListener("click", withErrorBoundary(openTrackerModal, "openTrackerModal"));
const trackerMilitaryRaidBtn = document.getElementById("trackerMilitaryRaidBtn");
if (trackerMilitaryRaidBtn) {
let raidTap = 0;
trackerMilitaryRaidBtn.addEventListener("click", () => {
clearTimeout(raidTap);
raidTap = setTimeout(() => triggerTrackerMilitaryRaid(), 300);
});
trackerMilitaryRaidBtn.addEventListener("dblclick", e => {
e.stopImmediatePropagation();
clearTimeout(raidTap);
toggleTrackerDebugView();
});
}
const trackerConfigBtn = document.getElementById("trackerConfigBtn");
if (trackerConfigBtn) trackerConfigBtn.addEventListener("click", toggleTrackerConfigsView);
const trackerCloseBtn = document.getElementById("trackerCloseBtn");
if (trackerCloseBtn) trackerCloseBtn.addEventListener("click", closeTrackerModal);
const trackerDeleteCancelBtn = document.getElementById("trackerDeleteCancelBtn");
const trackerDeleteOkBtn = document.getElementById("trackerDeleteOkBtn");
if (trackerDeleteCancelBtn) trackerDeleteCancelBtn.addEventListener("click", e => {
e.preventDefault();
e.stopPropagation();
hideTrackerDeleteConfirm(false);
});
if (trackerDeleteOkBtn) trackerDeleteOkBtn.addEventListener("click", e => {
e.preventDefault();
e.stopPropagation();
hideTrackerDeleteConfirm(true);
});
const trackerDeleteConfirm = document.getElementById("trackerDeleteConfirm");
if (trackerDeleteConfirm) trackerDeleteConfirm.addEventListener("click", e => {
if (e.target === trackerDeleteConfirm) {
e.preventDefault();
e.stopPropagation();
hideTrackerDeleteConfirm(false);
}
});
const trackerCopyDataBtn = document.getElementById("trackerCopyDataBtn");
if (trackerCopyDataBtn) trackerCopyDataBtn.addEventListener("click", function() {
if (isTrackerConfigsView()) {
if (window.bbCopyEntireLearningPage) window.bbCopyEntireLearningPage(trackerCopyDataBtn); else copyConfigsData();
} else copyTrackerData();
});
const trackerHeadTitle = document.getElementById("trackerHeadTitle");
if (trackerHeadTitle) trackerHeadTitle.addEventListener("click", () => {
if (!isTrackerPicksView()) setTrackerModalView("picks");
});
const trackerModal = document.getElementById("trackerModal");
if (trackerModal) {
trackerModal.addEventListener("click", e => {
if (e.target !== trackerModal) return;
if (Date.now() < g_trackerIgnoreBackdropUntil) return;
if (document.getElementById("trackerDeleteConfirm")?.classList.contains("open")) return;
closeTrackerModal();
});
}
const trackedPicksBody = document.getElementById("trackedPicksBody");
if (trackedPicksBody) trackedPicksBody.addEventListener("click", withErrorBoundary(handleTrackedPicksActionClick, "handleTrackedPicksActionClick"));
const leagueSelect = document.getElementById("leagueSelect");
if (leagueSelect) leagueSelect.addEventListener("change", onLeagueChange);
const fixturesTodayBtn = document.getElementById("fixturesTodayBtn");
if (fixturesTodayBtn) fixturesTodayBtn.addEventListener("click", withErrorBoundary(() => loadFixtures(0), "loadFixtures_today"));
const fixturesTomorrowBtn = document.getElementById("fixturesTomorrowBtn");
if (fixturesTomorrowBtn) fixturesTomorrowBtn.addEventListener("click", withErrorBoundary(() => loadFixtures(1), "loadFixtures_tomorrow"));
const fixtureSelect = document.getElementById("fixtureSelect");
if (fixtureSelect) fixtureSelect.addEventListener("change", onFixtureSelect);
if (fixtureSelect && typeof bbSportyPrefetchSlate === "function") {
[ "focus", "pointerdown", "touchstart", "mousedown" ].forEach(function(t) {
fixtureSelect.addEventListener(t, function() {
if (!window.__bbSlatePrefetchBusy) bbSportyPrefetchSlate("open-list");
}, {
passive: true
});
});
try {
var _bbPfTimer = null;
new MutationObserver(function() {
clearTimeout(_bbPfTimer);
_bbPfTimer = setTimeout(function() {
if (!window.__bbSlatePrefetchBusy) bbSportyPrefetchSlate("list-loaded");
}, 600);
}).observe(fixtureSelect, {
childList: true
});
} catch (_mo) {}
}
if (typeof bindLast5SeriesGuards === "function") bindLast5SeriesGuards();
let teamSearchTimeoutA = null;
let teamSearchTimeoutB = null;
const teamAName = document.getElementById("teamAName");
if (teamAName) {
teamAName.addEventListener("input", () => {
window.__bbMatchGen = (window.__bbMatchGen || 0) + 1;
clearTimeout(teamSearchTimeoutA);
teamSearchTimeoutA = setTimeout(() => onTeamInput("A"), 250);
});
}
const teamBName = document.getElementById("teamBName");
if (teamBName) {
teamBName.addEventListener("input", () => {
window.__bbMatchGen = (window.__bbMatchGen || 0) + 1;
clearTimeout(teamSearchTimeoutB);
teamSearchTimeoutB = setTimeout(() => onTeamInput("B"), 250);
});
}
const fetchBtn = document.getElementById("fetchBtn");
if (fetchBtn) fetchBtn.addEventListener("click", withErrorBoundary(fetchESPN, "fetchESPN"));
const runBtn = document.getElementById("runBtn");
if (runBtn) runBtn.addEventListener("click", withErrorBoundary(bbRunFresh, "runEngine"));
const clearBtn = document.getElementById("clearBtn");
if (clearBtn) clearBtn.addEventListener("click", clearAll);
document.querySelectorAll(".section").forEach(s => {
s.classList.add("collapsed");
s.classList.remove("locked");
});
const ls0 = document.getElementById("leagueSelect");
if (ls0) ls0.value = "";
const espnEl = document.getElementById("espnSection");
if (espnEl) espnEl.style.display = "none";
[ "a1HSection", "b1HSection", "h2h1HSection", "h1MarketSection", "aQxSection", "bQxSection" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = "none";
});
lockFrom("espnSection");
openSection("leagueSection");
setTimeout(async () => {
g_trackerSaveFailureCount = 0;
await refreshTrackerInBackground(true);
}, 50);
setInterval(() => {
try {
if (typeof archiveExpiredTrackedPicks === "function" && archiveExpiredTrackedPicks()) {
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
}
} catch (_globalHkErr) {
engineDebug("global archive sweep failed", {
error: _globalHkErr?.message || String(_globalHkErr)
});
}
}, 3e5);
let _lastResumeAt = 0;
const RESUME_SYNC_MIN_MS = 3 * 60 * 1e3;
let _lastResumeSyncAt = Date.now();
function resumeLiveTrackerNow() {
const _nowR = Date.now();
if (_nowR - _lastResumeAt < 1500) return;
_lastResumeAt = _nowR;
if (_nowR - _lastResumeSyncAt >= RESUME_SYNC_MIN_MS) {
_lastResumeSyncAt = _nowR;
refreshTrackerInBackground(true);
}
scheduleLiveClockPoll(0);
const modalOpen = document.getElementById("trackerModal")?.classList.contains("open");
if (modalOpen) startLiveClockTicker();
}
window.addEventListener("focus", () => resumeLiveTrackerNow());
window.addEventListener("pageshow", () => resumeLiveTrackerNow());
window.addEventListener("online", () => {
refreshTrackerInBackground(true);
try {
bbSyncRetryIfNeeded();
} catch (_phO) {}
});
window.addEventListener("offline", function() {
let banner = document.getElementById("offlineBanner");
if (!banner) {
banner = document.createElement("div");
banner.id = "offlineBanner";
banner.style.cssText = "position:fixed;top:0;left:0;right:0;background:#d91f26;color:#fff;padding:8px;text-align:center;font-weight:bold;z-index:9999;";
banner.textContent = "⚠️ You are offline. Some fetches may fail.";
document.body.prepend(banner);
}
banner.style.display = "block";
});
window.addEventListener("online", function() {
const banner = document.getElementById("offlineBanner");
if (banner) banner.style.display = "none";
});
window.addEventListener("beforeunload", () => {
if (g_activeFetchController) {
g_activeFetchController.abort();
}
});
const handleExit = () => {
if (isTrackerStateMeaningfullyEmpty(g_trackerState) && !bbTk3ReadDeleteQueue().length) return;
pushTrackerStateToServer(g_trackerState, true);
};
window.addEventListener("pagehide", handleExit);
document.addEventListener("visibilitychange", () => {
if (document.hidden) {
handleExit();
stopLiveClockTicker();
} else {
resumeLiveTrackerNow();
}
});
[ [ "aFTH2H", "ft" ], [ "bFTH2H", "ft" ], [ "a1HH2H", "h1" ], [ "b1HH2H", "h1" ], [ "a2HH2H", "h2" ], [ "b2HH2H", "h2" ] ].forEach(([id, kind]) => {
const el = document.getElementById(id);
if (!el) return;
const handleH2HInputSync = () => {
const tag = document.getElementById("h2hAutoTag");
if (tag) tag.style.display = "none";
invalidateFetchedAudit();
updateSectionLocks();
};
[ "input", "change", "paste" ].forEach(evt => {
el.addEventListener(evt, handleH2HInputSync);
});
});
const bucketMap = {};
[ "a", "b" ].forEach(p => Object.entries({ FT: "ft", "1H": "h1", "2H": "h2", Q1: "q1", Q2: "q2", Q3: "q3", Q4: "q4" }).forEach(([ box, market ]) => [ "Scored", "Allowed" ].forEach(kind => {
bucketMap[p + box + kind] = [ p === "a" ? "A" : "B", market ];
})));
Object.entries(bucketMap).forEach(([id, [side, bucket]]) => {
const el = document.getElementById(id);
if (el) {
const handleManualStatInput = () => {
g_fetchMeta[side][bucket] = {
source: "manual"
};
try {
if (typeof AppState !== "undefined" && AppState.context?.data?.[side]) {
const _srcMap = AppState.context.data[side].dataSourceByMarket || {};
_srcMap[bucket] = "manual";
AppState.context.data[side].dataSourceByMarket = _srcMap;
AppState.context.data[side].dataSource = _srcMap.ft || bucket !== "ft" && AppState.context.data[side].dataSource || "manual";
AppState.context.data[side].inputIntegrity = null;
}
} catch (_eManualSource) {}
const tagId = side === "A" ? "aAutoTag" : "bAutoTag";
const tagEl = document.getElementById(tagId);
if (tagEl) tagEl.style.display = "none";
const integrityTag = document.getElementById(side === "A" ? "aIntegrityTag" : "bIntegrityTag");
if (integrityTag) {
integrityTag.style.display = "inline";
integrityTag.style.color = "#6b7280";
integrityTag.textContent = "· manual";
}
try {
if (typeof bbRefreshHomeVenueReadouts === "function") bbRefreshHomeVenueReadouts();
} catch (_eHvrMan) {}
invalidateFetchedAudit();
updateSectionLocks();
};
[ "input", "change", "paste" ].forEach(evt => el.addEventListener(evt, handleManualStatInput));
}
});
FIELD_GROUPS.markets.concat(last5SeriesFieldIds().filter(id => !bucketMap[id] && ![ "aFTH2H", "bFTH2H", "a1HH2H", "b1HH2H" ].includes(id))).forEach(id => {
const el = document.getElementById(id);
if (el) el.addEventListener("input", () => {
invalidateFetchedAudit();
updateSectionLocks();
});
});
setFetchInputErrors([]);
setFetchAuditIssues([]);
validateFetchSection();
window.addEventListener("error", event => {
if ((event?.message === "Script error." || event?.message === "Script error") && (!event?.lineno || event.lineno === 0)) {
return;
}
const detail = {
message: event?.message || "Unknown runtime error",
file: event?.filename || "inline",
line: event?.lineno || 0,
column: event?.colno || 0,
stack: event?.error?.stack || "No stack trace attached"
};
engineDebug("FATAL RUNTIME ERROR", detail);
});
if (!window.__BB_GLOBAL_REJECTION_LISTENER__) {
window.__BB_GLOBAL_REJECTION_LISTENER__ = function(event) {
const err = event && event.reason;
const detail = {
message: err && err.message ? err.message : String(err),
stack: err && err.stack ? err.stack : "No stack trace available",
expected: !!(err && err.bbExpectedNetwork === true)
};
if (typeof engineDebug === "function") engineDebug("UNHANDLED PROMISE REJECTION", detail);
};
window.addEventListener("unhandledrejection", window.__BB_GLOBAL_REJECTION_LISTENER__);
}
const inputsCopyBtn = document.getElementById("inputsCopyBtn");
if (inputsCopyBtn) {
inputsCopyBtn.addEventListener("click", () => {
const ids = [ "leagueSelect", "teamAName", "teamBName" ].concat([ ...document.querySelectorAll("input[id]") ].map(e => e.id).filter(id => /(Market|Scored|Allowed|H2H|Home|Away)$/.test(id) && /^(a|b|h|q|l|f|team)/.test(id)));
const out = {};
ids.forEach(id => {
const el = document.getElementById(id);
if (el && el.value && el.value.trim()) out[id] = el.value.trim();
});
try {
const picks = window.__lastRunFinalPicks || [];
if (picks.length) {
out.noPlayLog = picks.map(function(pk) {
return {
market: pk.marketKey || pk.name,
pick: pk.pick,
reason: pk.noPlayReason || pk.playReason || pk.whyPick || "" || null,
copyLog: pk.copyLog || null
};
});
}
} catch (_np) {}
const text = JSON.stringify(out, null, 2);
const setFb = ok => {
inputsCopyBtn.textContent = ok ? "✅" : "❌";
setTimeout(() => {
inputsCopyBtn.textContent = "🗒️";
}, 1800);
};
copyTextToClipboard(text, setFb);
});
}
});
