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
