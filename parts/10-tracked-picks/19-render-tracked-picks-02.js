/* PART of index.html. */
function renderTrackedPicks() {
try { if (window.bbOnePick) window.bbOnePick.changed(); } catch (_op) {}
try {
if (typeof archiveExpiredTrackedPicks === "function") archiveExpiredTrackedPicks();
} catch (_archErr) {
engineDebug("renderTrackedPicks: archive sweep failed", {
error: _archErr?.message || String(_archErr)
});
}
const summaryEl = document.getElementById("trackerSummary");
const emptyEl = document.getElementById("trackerEmpty");
const wrapEl = document.getElementById("trackedPicksWrap");
const bodyEl = document.getElementById("trackedPicksBody");
if (!summaryEl || !emptyEl || !wrapEl || !bodyEl) return;
try { if (typeof bbRenderWaitingGames === "function") bbRenderWaitingGames(); } catch (_wgE) {}
const active = (Array.isArray(AppState.tracker.state.activePicks) ? AppState.tracker.state.activePicks : []).filter(p => isRetainedMarketKey(p?.marketKey));
const archived = (Array.isArray(AppState.tracker.state.archivedPicks) ? AppState.tracker.state.archivedPicks : []).filter(p => isRetainedMarketKey(p?.marketKey));
const _recentArchivedSettled = archived.filter(p => {
if (!p) return false;
const st = String(p.resultStatus || "").toLowerCase();
return (st === "win" || st === "loss" || st === "push") && isTrackedPickVisibleOnPage(p);
});
const allPicks = [ ...active, ..._recentArchivedSettled ];
const uniquePicksMap = new Map;
allPicks.forEach(p => {
const sig = typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
if (!uniquePicksMap.has(sig) || getTrackedPickTimeMs(p) > getTrackedPickTimeMs(uniquePicksMap.get(sig))) {
uniquePicksMap.set(sig, p);
}
});
const _phPending = p => !bbTrackerPickOutcome(p) && [ "", "pending" ].includes(String(p?.resultStatus || "").toLowerCase());
const _phKey = p => typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
const _phKept = bbTrackerLook(), _phPendKeys = _phKept.keys || (_phKept.keys = new Set(getCanonicalTrackedPicksPool().filter(_phPending).map(_phKey).filter(Boolean)));
const _phLive = new Map;
[ ...active, ...archived ].forEach(p => {
if (!p) return;
const k = _phKey(p); /* the key prepares the pick itself */
if (!k || !_phPendKeys.has(k)) return;
const cur = _phLive.get(k);
if (!cur || !_phPending(cur) && _phPending(p)) _phLive.set(k, p);
});
/* Owner 2 Jan 2027: NO PLAY games must not show in the tracked picks table
   at all — pending or settled/regraded. They stay saved for the learner. */
const bbIsNoPlayTracked = p => !!p && (p.nowOff === true || p.noPlay === true || p.regradedPlayStatus === "NO PLAY" || [ p.pick, p.predictionText, p.displayPick, p.bufferedPickText ].some(v => String(v || "").trim().toUpperCase() === "NO PLAY"));
const _phPendingRows = [ ..._phLive.values() ].filter(p => bbTrackerPickOnPage(p) && !bbIsNoPlayTracked(p) && getAllowedMarketsForLeague(p && p.league).has(p && p.marketKey));
const visiblePicks = [ ..._phPendingRows, ...Array.from(uniquePicksMap.values()).filter(p => !_phPending(p)).filter(p => !bbIsNoPlayTracked(p)).filter(isTrackedPickVisibleOnPage).filter(p => getAllowedMarketsForLeague(p && p.league).has(p && p.marketKey)) ];
window.__trackerRenderLimit = Math.max(window.__trackerRenderLimit || 50, _phPendingRows.length + 10);
const _bbAutoFilter = window.__bbAutoFilter === "mine" || window.__bbAutoFilter === "auto" ? window.__bbAutoFilter : "all";
const _bbFilteredPicks = _bbAutoFilter === "all" ? visiblePicks : visiblePicks.filter(p => _bbAutoFilter === "auto" ? p && p.autoPick === true : !(p && p.autoPick === true));
const displayPicks = bbSortTrackedPicksByStatusAndStartTime(_bbFilteredPicks).slice(0, window.__trackerRenderLimit);
if (_phKept.stats !== AppState.tracker.state.stats || !_phKept.stats) _phKept.stats = rebuildTrackerStats();
renderTrackerAnalytics();
renderTrackerDebugPanel();
if (!document.getElementById("trackerSummaryCounts")) summaryEl.innerHTML = '<span id="trackerSummaryCounts"></span>';
bbRenderTrackerSummaryHeader();
const _bbAfStyle = v => "font-size:11px;font-weight:800;padding:3px 10px;border-radius:12px;border:1px solid var(--muted);cursor:pointer;" + (v === _bbAutoFilter ? "background:var(--tracker-strong, #333);color:var(--panel, #fff);" : "background:transparent;color:inherit;");
try {
  const _bbHad = document.getElementById("bbAutoFilterBar");
  if (_bbHad) _bbHad.querySelectorAll("[data-auto-filter]").forEach(b => { b.style.cssText = _bbAfStyle(b.dataset.autoFilter); });
  else {
  const _bbAf = document.createElement("div");
  _bbAf.id = "bbAutoFilterBar";
  _bbAf.style.cssText = "display:flex;gap:6px;margin:6px 0 2px;flex-wrap:wrap;";
  [["all", "All"], ["mine", "My picks"], ["auto", "Auto"]].forEach(([v, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.dataset.autoFilter = v;
    b.style.cssText = _bbAfStyle(v);
    b.onclick = () => { window.__bbAutoFilter = v; renderTrackedPicks(); };
    _bbAf.appendChild(b);
  });
  summaryEl.appendChild(_bbAf);
  }
} catch (_bbAfE) {}
const savedCount = Array.isArray(AppState.tracker.state.activePicks) ? AppState.tracker.state.activePicks.length + (Array.isArray(AppState.tracker.state.archivedPicks) ? AppState.tracker.state.archivedPicks.length : 0) : 0;
if (!displayPicks.length) {
emptyEl.style.display = isTrackerPicksView() ? "block" : "none";
emptyEl.textContent = TableView.empty(savedCount, _bbAutoFilter);
wrapEl.style.display = "block";
g_trackerRenderToken++;
bodyEl.innerHTML = "";
return;
}
emptyEl.style.display = "none";
wrapEl.style.display = "block";
const _renderTok = ++g_trackerRenderToken;
requestAnimationFrame(() => {
if (_renderTok !== g_trackerRenderToken) return;
const _refocus = bbKeepFocus(bodyEl);
bodyEl.innerHTML = displayPicks.map(p => {
const status = String(p.resultStatus || "pending").toLowerCase();
const _liveInfoRaw = status === "pending" && p.eventId ? g_liveGameStatus.get(p.eventId) : null;
const _liveInfo = bbLiveNormalizeInfo(_liveInfoRaw);
const statusClass = status === "win" ? "track-win" : status === "loss" ? "track-loss" : status === "push" ? "track-push" : _liveInfo ? "pred-noplay" : "track-pending";
const grade = bbNormalizeGradeLabel(p.confidenceGrade || p.confidence || "NaN");
const encSig = bbSigEncode(p.signature || makeTrackedSignature(p) || "");
let statusHtml = "";
if (status === "pending") {
const settleSig = p.signature || makeTrackedSignature(p) || "";
const pId = "settle-" + Array.from(settleSig).reduce((h, ch) => (h << 5) - h + ch.charCodeAt(0) | 0, 0).toString(36).replace("-", "n");
const _liveClockLabel = _liveInfo ? (() => {
return bbLiveClockText(bbLiveNormalizeInfo(_liveInfo));
})() : null;
