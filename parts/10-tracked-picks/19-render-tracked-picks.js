/* PART of index.html. */
let g_trackerScrollLockY = 0;
function lockPageBehindTracker() {
if (document.body.classList.contains("tracker-open")) return;
g_trackerScrollLockY = window.scrollY || window.pageYOffset || 0;
document.body.classList.add("tracker-open");
document.body.style.top = `-${g_trackerScrollLockY}px`;
}
function unlockPageBehindTracker() {
const y = g_trackerScrollLockY || 0;
document.body.classList.remove("tracker-open");
document.body.style.top = "";
window.scrollTo(0, y);
}
let _trackerHousekeepingTimer = null;
function startTrackerHousekeepingTicker() {
stopTrackerHousekeepingTicker();
_trackerHousekeepingTimer = setInterval(() => {
try {
const _hkModal = document.getElementById("trackerModal");
if (!_hkModal || !_hkModal.classList.contains("open")) return;
if (typeof window.bbBgOk === "function" && !window.bbBgOk()) return;
renderTrackedPicks();
} catch (_hkErr) {
engineDebug("tracker housekeeping tick failed", {
error: _hkErr?.message || String(_hkErr)
});
}
}, 6e4);
}
function stopTrackerHousekeepingTicker() {
if (_trackerHousekeepingTimer) {
clearInterval(_trackerHousekeepingTimer);
_trackerHousekeepingTimer = null;
}
}
async function openTrackerModal() {
const modal = document.getElementById("trackerModal");
if (!modal) return;
g_trackerModalView = "picks";
window.__trackerRenderLimit = 50;
lockPageBehindTracker();
window.__trackerOpener = document.activeElement;
modal.classList.add("open");
modal.setAttribute("aria-hidden", "false");
try { document.getElementById("trackerCloseBtn").focus({ preventScroll: true }); } catch (_f) {}
updateTrackerInsightsButton();
syncTrackerModalView();
/* Design: the page is on the screen before its picks are worked out. */
if (window.__bbShadowRun !== true && !document.hidden) await new Promise(go => { requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); });
try { await window.primeTrackerStateForRun(); } catch (_prime) { engineDebug("tracker not ready", { error: _prime?.message || String(_prime) }); }
if (!modal.classList.contains("open")) return;
refreshTrackerInBackground(true);
scheduleLiveClockPoll(0);
startLiveClockTicker();
startTrackerHousekeepingTicker();
}
function closeTrackerModal() {
const modal = document.getElementById("trackerModal");
if (!modal) return;
g_trackerModalView = "picks";
clearTrackerFollowupRefresh();
clearTimeout(_liveClockPollTimer);
_liveClockPollTimer = null;
stopLiveClockTicker();
stopTrackerHousekeepingTicker();
modal.classList.remove("open");
syncTrackerModalView();
modal.setAttribute("aria-hidden", "true");
unlockPageBehindTracker();
const opener = window.__trackerOpener, goBack = () => { try { if (opener && document.contains(opener) && (document.activeElement === document.body || modal.contains(document.activeElement)) && !modal.classList.contains("open")) opener.focus({ preventScroll: true }); } catch (_f) {} };
window.__trackerOpener = null;
goBack();
setTimeout(goBack, 200); /* the page behind comes back a moment later */
}
let g_trackerRenderToken = 0;
function isRetainedMarketKey(marketKey) {
return new Set([ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4", "handicap", "w_ou" ]).has(String(marketKey || "").toLowerCase()) || MoreMarkets.has(marketKey);
}
function bbTrackerLeagueLabel(key) {
const k = String(key || "");
if (!k) return "";
try {
const ls = document.getElementById("leagueSelect");
if (ls && ls.options) {
for (let i = 0; i < ls.options.length; i++) {
if (String(ls.options[i].value) === k) return String(ls.options[i].textContent || k).trim() || k;
}
}
} catch (_tlE) {}
return k;
}
/* Design: a handicap pick reads "Toronto Bears -5.5" on every screen, with the name of the team and the sign of the line */
function bbTableText(p) {
const line = p.lineAtPick != null ? p.lineAtPick : p.line, raw = String(p.predictionText || p.pick || "NaN").replace(/^[—–-]+$/, "NaN"), m = String(p.marketKey || "").toLowerCase() === "handicap" ? /^(HOME|AWAY|TEAM A|TEAM B)\b/i.exec(raw.trim()) : null;
return m ? TableView.hcpPick(/^(HOME|TEAM A)$/i.test(m[1]) ? "home" : "away", p.homeTeam && (p.homeTeam !== "—" && p.homeTeam !== "NaN") ? p.homeTeam : "Team A", p.awayTeam && (p.awayTeam !== "—" && p.awayTeam !== "NaN") ? p.awayTeam : "Team B", line) : formatTotalsPickWithLine(raw, p.marketKey, line);
}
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
/* Design (owner's order of 23 Dec 2026): a pick that turned to NO PLAY leaves the table at once. It stays saved until its game starts, so it is back when its line is playable again. */
const _phPendingRows = [ ..._phLive.values() ].filter(p => bbTrackerPickOnPage(p) && p.nowOff !== true && getAllowedMarketsForLeague(p && p.league).has(p && p.marketKey));
const visiblePicks = [ ..._phPendingRows, ...Array.from(uniquePicksMap.values()).filter(p => !_phPending(p)).filter(isTrackedPickVisibleOnPage).filter(p => getAllowedMarketsForLeague(p && p.league).has(p && p.marketKey)) ];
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
const _pendingLabel = _liveClockLabel ? "" : TableView.stale(safeParseDate(p.eventDate)) ? "STALE" : "PENDING";
const _liveBlock = _liveClockLabel ? (() => {
const _regP2 = getLeagueRegulationPeriods(_liveInfo.league || "");
const _curP2 = bbLiveEffectivePeriod(bbLiveNormalizeInfo({
..._liveInfo,
eventId: p.eventId
}));
const safeClock = escapeHtml(bbLiveClockText(bbLiveNormalizeInfo({
...bbLiveInterpolatedInfo(_liveInfo),
eventId: p.eventId
})));
const _lq = g_bbLiveQ.get(String(p.eventId)) || _liveInfo.qScores || {};
const _qH2 = _lq.home || [], _qA2 = _lq.away || [];
const _qH3 = _qH2.slice(), _qA3 = _qA2.slice();
let _liveQi = -1;
if (Number.isFinite(_liveInfo.homeScore) && Number.isFinite(_liveInfo.awayScore) && _curP2 > 0 && _curP2 <= _regP2 + 10) {
const _ci = _curP2 - 1;
let _priorH = 0, _priorA = 0, _priorOk = true;
for (let _pi = 0; _pi < _ci; _pi++) {
const _ph = Number(_qH2[_pi]), _pa = Number(_qA2[_pi]);
if (_qH2[_pi] == null || _qA2[_pi] == null || !bbStrictFinite(_ph) || !bbStrictFinite(_pa)) {
_priorOk = false;
break;
}
_priorH += _ph;
_priorA += _pa;
}
const _dH = Math.round(_liveInfo.homeScore) - _priorH, _dA = Math.round(_liveInfo.awayScore) - _priorA;
if (_priorOk && _dH >= 0 && _dA >= 0) {
_qH3[_ci] = _dH;
_qA3[_ci] = _dA;
_liveQi = _ci;
}
}
const _maxQ2 = Math.min(Math.max(_curP2, Math.min(_qH3.length, _regP2)), _regP2 + 10);
let _qRowsHtml = "";
const _liveTurned = bbLiveTeamAIsAway(p);
for (let _qi = 0; _qi < _maxQ2; _qi++) {
const _qHv = Number(_qH3[_qi]), _qAv = Number(_qA3[_qi]);
if (_qH3[_qi] != null && _qA3[_qi] != null && bbStrictFinite(_qHv) && bbStrictFinite(_qAv) && (_qHv > 0 || _qAv > 0 || _qi === _liveQi)) {
const _ql = bbLivePeriodRowLabel(_qi, _regP2);
_qRowsHtml += `<div style="font-size:7px;font-weight:900;line-height:1.25;color:var(--text);white-space:nowrap;letter-spacing:0;">${_ql}<span style="display:inline-block;min-width:13px;text-align:right;">${Math.round(_liveTurned ? _qAv : _qHv)}</span>:<span style="display:inline-block;min-width:13px;">${Math.round(_liveTurned ? _qHv : _qAv)}</span></div>`;
}
}
const _hasLiveScore = Number.isFinite(_liveInfo.homeScore) && Number.isFinite(_liveInfo.awayScore);
const homeTotal = _hasLiveScore ? Math.round(_liveTurned ? _liveInfo.awayScore : _liveInfo.homeScore) : null;
const awayTotal = _hasLiveScore ? Math.round(_liveTurned ? _liveInfo.homeScore : _liveInfo.awayScore) : null;
return `<div style="color:var(--muted);font-size:8px;font-weight:900;line-height:1.0;letter-spacing:0.3px;margin-bottom:1px;">LIVE</div><div style="font-size:12px;font-weight:900;line-height:1.2;margin-bottom:2px;color:var(--tracker-strong);">${_hasLiveScore ? homeTotal + " : " + awayTotal : ""}</div><div style="font-size:6px;font-weight:800;line-height:1.1;margin-bottom:1px;color:var(--muted);white-space:nowrap;"><span style="font-size:5px;">⏰</span><span data-live-clk="${escapeHtml(p.eventId)}"> ${safeClock}</span></div>${_qRowsHtml}`;
})() : "";
const _settleSigAttr = bbSigEncode(settleSig);
statusHtml = `\n        <div class="tracker-disp-toggle" role="button" tabindex="0" data-pid="${pId}" data-settle-sig="${_settleSigAttr}" style="font-weight:900; font-size:10px; cursor:pointer; text-decoration:underline dotted #ccc; " title="${_liveClockLabel ? "Live game — click to settle" : "Click to settle"}">${_liveBlock}${_pendingLabel}</div>\n        <div id="act-${pId}" style="display:none; flex-direction:column; align-items:center; gap:2px; margin-top:-2px;">\n          <div style="font-size:8px; font-weight:900; opacity:0.6; margin-bottom:1px; color:var(--text);">SETTLE</div>\n          <button class="tracker-manual-btn tracker-settle-btn" data-manual-settle="win" data-sig="${encSig}" style="padding:0 !important; width:28px !important; min-width:28px !important; height:16px !important; min-height:16px !important; font-size:9px !important; line-height:16px !important;">W</button>\n          <button class="tracker-manual-btn tracker-settle-btn" data-manual-settle="loss" data-sig="${encSig}" style="padding:0 !important; width:28px !important; min-width:28px !important; height:16px !important; min-height:16px !important; font-size:9px !important; line-height:16px !important;">L</button>\n          <button class="tracker-manual-btn tracker-settle-btn" data-manual-settle="push" data-sig="${encSig}" style="padding:0 !important; width:28px !important; min-width:28px !important; height:16px !important; min-height:16px !important; font-size:9px !important; line-height:16px !important;">P</button>\n          <div class="tracker-custom-settle-btn" role="button" tabindex="0" data-sig="${encSig}" style="font-size:8px; text-decoration:underline; cursor:pointer; margin-top:8px; padding:8px 6px; font-weight:800; opacity:0.7;">CUSTOM</div>\n        </div>`;
} else {
const encSig = bbSigEncode(p.signature || makeTrackedSignature(p) || "");
statusHtml = `<div class="tracker-settled-edit-btn" role="button" tabindex="0" data-sig="${encSig}" style="cursor:pointer;" title="Click to edit or revert">${TableView.word(p)}</div>`;
if (p.actualScore) statusHtml += TableView.scoreHtml(p.actualScore); else if (p.soFar && bbEarlySettled(p)) statusHtml += TableView.scoreHtml(p.soFar);
if ([ "win", "loss", "push" ].includes(p.engineResultStatus) && p.engineResultStatus !== status) {
statusHtml += `<div style="font-size:9px; color:#d91f26; margin-top:2px; font-weight:900;" title="The live in-game calculation disagreed with the final settled result">⚠ MID: ${safeText(String(p.engineResultStatus).toUpperCase())}</div>`;
}
}
return `\n      <tr>\n        <td>${safeText(formatTrackedDate(p.eventDate || p.createdAt))}</td>\n        <td style="font-weight:800; text-transform:uppercase; font-size:10px;">${p.league ? safeText(String(bbTrackerLeagueLabel(p.league)).toUpperCase()) : '<span style="text-transform:none">NaN</span>'}</td>\n        <td style="font-weight:900; text-transform:uppercase;">${MatchOpen.link({ league: p.league, id: p.eventId, home: p.homeTeam, away: p.awayTeam, start: p.eventDate }, (p.homeTeam && (p.homeTeam !== "—" && p.homeTeam !== "NaN") ? p.homeTeam : "A") + " vs " + (p.awayTeam && (p.awayTeam !== "—" && p.awayTeam !== "NaN") ? p.awayTeam : "B"))}</td>\n        <td style="font-weight:800;">${safeText(String(p.marketName && p.marketName !== "—" && p.marketName !== "NaN" ? p.marketName : "NaN").split("<")[0].trim())}</td>\n        <td>${safeText(formatPickLine(p))}</td>\n        <td style="white-space: nowrap; font-size: 11px;"><span class="tracker-delete-pick-btn" role="button" tabindex="0" data-sig="${encSig}" style="cursor:pointer;" title="Click to permanently delete this pick">${safeText(bbTableText(p))}</span>${window.bbOnePick && window.bbOnePick.locked(p) ? ' <span class="lock">🔒</span>' : ""}${p.autoPick === true ? ' <span class="bb-auto-badge" title="Predicted automatically by the whole-slate job" style="font-size:9px;font-weight:900;padding:1px 5px;border-radius:8px;border:1px solid currentColor;opacity:0.8;">AUTO</span>' : ""}${bbLineNoteHtml(p)}</td>\n        <td class="conf-none">${safeText(grade)}${typeof window.bbDqChipHtml === "function" ? window.bbDqChipHtml(p) : ""}</td>\n        <td class="${statusClass}"><div class="tracker-status-stack">${statusHtml}</div></td>\n      </tr>\n    `;
}).join("");
_refocus();
try {
const _open = window.__bbTrackerOpenSettle || {};
const _rows = bodyEl.querySelectorAll(".tracker-disp-toggle[data-settle-sig]");
_rows.forEach(function(tog) {
const _sig = tog.getAttribute("data-settle-sig") || "";
if (!_sig || !_open[_sig]) return;
const act = document.getElementById("act-" + (tog.getAttribute("data-pid") || ""));
if (act) {
act.style.display = "flex";
tog.style.display = "none";
}
});
} catch (_openE) {}
if (_bbFilteredPicks.length > window.__trackerRenderLimit) {
bodyEl.innerHTML += `\n      <tr>\n        <td colspan="8" style="padding:10px; text-align:center;">\n          <button onclick="window.__trackerRenderLimit += 50; renderTrackedPicks();" style="background:#3a404c; color:#fff; border:none; padding:8px 16px; font-weight:bold; cursor:pointer;">Load More</button>\n        </td>\n      </tr>\n    `;
}
});
}
/* the button that had the keyboard is found again by its own marks after the table was drawn anew */
function bbKeepFocus(box) {
const el = document.activeElement;
if (!el || el === box || !box.contains(el)) return () => {};
const sel = el.tagName.toLowerCase() + Array.from(el.attributes).filter(a => /^(?:data-|id$|class$)/.test(a.name)).map(a => "[" + a.name + "=" + JSON.stringify(a.value) + "]").join("");
return () => { try { if (document.activeElement === document.body) { const again = box.querySelector(sel); if (again) again.focus({ preventScroll: true }); } } catch (_f) {} };
}
let g_lastRenderedTrackerVersion = null;
/* everything that the report and the debug page show, as one short text */
function bbReportViewKey(view) {
const hash = a => { let h = 0; const t = (Array.isArray(a) ? a : []).map(x => typeof x === "string" ? x : JSON.stringify(x)).join("\n"); for (let i = 0; i < t.length; i++) h = (h << 5) - h + t.charCodeAt(i) | 0; return (a || []).length + ":" + h; };
let proof = "";
try { proof = localStorage.getItem("BB_OOS_VALIDATION_RESULTS") || ""; } catch (_e) {}
return [ view, g_trackerState.updatedAt, document.getElementById("leagueSelect")?.value || "", hash([ proof ]), hash(AppState.debug && AppState.debug.engineLog), hash(AppState.debug && AppState.debug.trackerLog) ].join("|");
}
