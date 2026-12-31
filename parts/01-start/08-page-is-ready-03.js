/* PART of index.html. */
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
