/* PART of index.html. */
function renderEngineDebugPanel() {
if (isTrackerDebugView() || isTrackerReportView()) {
renderTrackerAnalytics();
}
}
const AFDB = function() {
const LOG_LIMIT = 600;
let _log = [];
let _isOpen = false;
let _showOnlyErrors = false;
let _currentLogLevel = "ALL";
const LEVELS = {
BOOT: {
color: "#7aa6ff"
},
NET: {
color: "#4ea9ff"
},
FETCH: {
color: "#49d45f"
},
FILL: {
color: "#2aff9e"
},
PICK: {
color: "#d4af37"
},
H2H: {
color: "#c678dd"
},
SUCCESS: {
color: "#49d45f"
},
WARN: {
color: "#ffcf73"
},
ERROR: {
color: "#ff5c61"
},
INFO: {
color: "#aaa"
},
ENGINE: {
color: "#d4af37"
},
TRACKER: {
color: "#4ea9ff"
},
VERDICT: {
color: "#49d45f"
}
};
const ICONS = {
BOOT: "⚙️",
NET: "🌐",
FETCH: "📡",
FILL: "✏️",
PICK: "📌",
H2H: "🔄",
SUCCESS: "✅",
WARN: "⚠️",
ERROR: "❌",
INFO: "ℹ️",
ENGINE: "⚙️",
TRACKER: "📊",
VERDICT: "🎖️"
};
function esc(s) {
if (typeof escapeHtml === "function") return escapeHtml(s);
if (typeof safeText === "function") return safeText(s);
return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function log(level, section, msg, data) {
const entry = {
ts: bbFmt12Time(new Date, true),
level: level,
section: section || "CORE",
msg: msg,
data: data !== undefined ? data : null
};
_log.unshift(entry);
if (_log.length > LOG_LIMIT) _log = _log.slice(0, LOG_LIMIT);
if (_isOpen) _render();
}
function clear() {
_log = [];
_render();
}
function toggleFilter() {
const levels = [ "ALL", "ERROR", "WARN" ];
_currentLogLevel = levels[(levels.indexOf(_currentLogLevel) + 1) % levels.length];
_showOnlyErrors = _currentLogLevel !== "ALL";
_render();
}
function copy(btnEl) {
const visibleLogs = _log.filter(e => _currentLogLevel === "ALL" || e.level === _currentLogLevel || _currentLogLevel === "ERROR" && e.level === "VERDICT" || _currentLogLevel === "WARN" && (e.level === "ERROR" || e.level === "VERDICT"));
const textArr = visibleLogs.slice().reverse().map(e => {
let line = "[" + e.ts + "] [" + e.level + "] [" + e.section + "] " + e.msg;
if (e.data !== null) {
try {
line += " | " + JSON.stringify(e.data);
} catch (x) {
line += " | " + String(e.data);
}
}
return line;
});
const text = textArr.join(String.fromCharCode(10, 10));
const finish = ok => {
if (!ok) log("WARN", "AFDB", "Clipboard blocked — log not copied");
if (btnEl && !btnEl.isConnected) btnEl = [ ...document.querySelectorAll("#afdbPanel button") ].find(b => (b.getAttribute("onclick") || "").includes("AFDB.copy")) || btnEl;
if (btnEl) {
const origText = "📋 Copy Log";
btnEl.innerHTML = ok ? "✅ COPIED!" : "❌ FAIL";
setTimeout(() => {
if (btnEl) btnEl.innerHTML = origText;
}, 1500);
}
};
copyTextToClipboard(text, finish);
}
function _render() {
const panel = document.getElementById("afdbPanel");
if (!panel) return;
const visibleLogs = _log.filter(e => _currentLogLevel === "ALL" || e.level === _currentLogLevel || _currentLogLevel === "ERROR" && e.level === "VERDICT" || _currentLogLevel === "WARN" && (e.level === "ERROR" || e.level === "VERDICT"));
const logRows = visibleLogs.map(e => {
const def = LEVELS[e.level] || LEVELS.INFO;
const icon = ICONS[e.level] || "•";
let dataHtml = "";
if (e.data !== null) {
let ds;
try {
ds = typeof e.data === "object" ? JSON.stringify(e.data, null, 2) : String(e.data);
} catch (x) {
ds = String(e.data);
}
dataHtml = '<pre style="color:#888;font-size:9px;margin:4px 0 0 0;padding:6px;background:#070707;border-left:2px solid #222;white-space:pre-wrap;word-break:break-all;">' + esc(ds) + "</pre>";
}
return '<div style="padding:8px;border-bottom:1px solid #151515;"><div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;"><span style="color:#555;font-size:9px;min-width:65px;flex-shrink:0;">' + esc(e.ts) + '</span><span style="color:' + def.color + ';font-size:10px;font-weight:900;min-width:75px;flex-shrink:0;">' + icon + " " + esc(e.level) + '</span><span style="color:#777;font-size:9px;min-width:80px;flex-shrink:0;">[' + esc(e.section) + ']</span><span style="color:' + def.color + ';font-size:11px;font-weight:700;flex:1;white-space:pre-wrap;">' + esc(e.msg) + "</span></div>" + dataHtml + "</div>";
}).join("");
const headerBtns = '<button onclick="AFDB.copy(this)" style="background:#111;border:1px solid #333;color:#49d45f;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">📋 Copy Log</button><button onclick="AFDB.clear()" style="background:#111;border:1px solid #333;color:#ff5c61;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">🗑️ Clear</button><button onclick="triggerTrackerMilitaryRaid()" style="background:#2a0608;border:1px solid #d91f26;color:#fff;padding:6px 12px;font-size:11px;font-weight:900;cursor:pointer;border-radius:4px;box-shadow:0 0 8px rgba(217,31,38,0.4);">🚨 MILITARY RAID</button><button onclick="window.openVisualReportFromDebug()" style="background:#111;border:1px solid #333;color:#d4af37;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">📊 Tracker Report</button><button onclick="AFDB.close()" style="background:#111;border:1px solid #555;color:#ccc;padding:6px 12px;font-size:11px;font-weight:900;cursor:pointer;border-radius:4px;">✕ Close</button>';
const emptyMsg = _log.length ? "No entries at this level." : "No log entries yet. Run a fetch.";
const filterLabel = `🎯 LEVEL: ${_currentLogLevel}`;
const wasAt = panel.children[1] ? panel.children[1].scrollTop : 0, wasHigh = panel.children[1] ? panel.children[1].scrollHeight : 0;
panel.innerHTML = '<div style="background:#080808;border-bottom:1px solid #222;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex-shrink:0;position:relative;">' + bbUsageBadgeHtml() + '<div style="display:flex;align-items:center;gap:6px;"><button type="button" id="appNotifyBtn" title="Notifications" aria-label="Notifications" onclick="window.appNotifyPanel&&window.appNotifyPanel()" style="background:none;border:0;font-size:18px;padding:0 2px;cursor:pointer;line-height:1;">\ud83d\udd14</button><div style="color:#d4af37;font-size:14px;font-weight:900;letter-spacing:1px;">🔬 AUTO-FETCH DEBUG BRAIN (BB)</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;">' + headerBtns + "</div></div>" +  '<div style="display:flex;flex-direction:column;flex:1;overflow-y:auto;background:#0a0a0a;"><div style="flex:1;"><div style="padding:10px 12px;background:#111;color:#d4af37;font-size:11px;font-weight:900;text-transform:uppercase;position:sticky;top:0;z-index:10;border-bottom:1px solid #222;display:flex;justify-content:space-between;align-items:center;"><span>📡 FETCH & ENGINE LOGS</span><button onclick="AFDB.toggleFilter()" style="background:none;border:none;color:#4ea9ff;font-size:14px;font-weight:bold;cursor:pointer;">' + filterLabel + '</button></div><div style="padding-bottom:15px;">' + (logRows || '<div style="color:#555;font-size:12px;text-align:center;padding:30px;font-weight:bold;">' + emptyMsg + "</div>") + "</div></div></div>";
if (wasAt && panel.children[1]) panel.children[1].scrollTop = wasAt + Math.max(0, panel.children[1].scrollHeight - wasHigh); /* new lines come in at the top: the line that is being read stays in its place */
}
function open() {
_isOpen = true;
const ov = document.getElementById("afdbOverlay");
if (ov) {
ov.style.display = "flex";
_render();
}
try { bbUsageRefresh(); } catch (_u) {}
}
function close() {
_isOpen = false;
const ov = document.getElementById("afdbOverlay");
if (ov) ov.style.display = "none";
}
return {
log: log,
clear: clear,
copy: copy,
toggleFilter: toggleFilter,
open: open,
close: close,
get isOpen() {
return _isOpen;
},
get logs() {
return _log;
}
};
}();
window.AFDB = AFDB;
window.openVisualReportFromDebug = function() {
if (typeof AFDB !== "undefined" && typeof AFDB.close === "function") AFDB.close();
if (typeof openTrackerModal === "function") openTrackerModal();
if (typeof setTrackerModalView === "function") setTrackerModalView("report");
};
function applyGlobalEngineAlertState() {
const on = !!(AppState.ui && AppState.ui.alertNeedsReview) && !(window.__bbFetchBusy > 0);
try {
if (on) document.body.classList.add("engine-alert"); else document.body.classList.remove("engine-alert");
} catch (_e) {}
renderHeaderErrorState();
if (typeof updateTrackerInsightsButton === "function") updateTrackerInsightsButton();
}
function triggerGlobalEngineAlert(line = "", settled = false) {
if (window.__bbFetchBusy > 0) {
try {
(window.__bbDeferredAlerts = window.__bbDeferredAlerts || []).push(String(line || ""));
} catch (_d) {}
return;
}
try {
const _sig = window.__abortSignal;
if (!settled && !/UNHANDLED PROMISE REJECTION|crashed:/.test(String(line || "")) && /fetch|summary|proxy|direct skipped|abort/i.test(String(line || "")) && (!_sig || _sig.aborted) && window.__bbMatchGen) return;
} catch (_e) {}
if (line) AppState.ui.alertLastLine = String(line);
if (line && ownAlarmText(line)) AppState.ui.alertOwnLine = String(line);
AppState.ui.alertNeedsReview = true;
try {
if (typeof AFDB !== "undefined" && AFDB && typeof AFDB.log === "function") AFDB.log("ERROR", "ALERT", String(line || "Engine alert — review"), {
source: "triggerGlobalEngineAlert"
});
} catch (_eAlertLog) {}
try {
document.body.classList.add("engine-alert");
const btn = document.getElementById("headerErrorBtn");
if (btn) {
btn.classList.add("active");
btn.style.display = "";
btn.style.opacity = "1";
btn.style.pointerEvents = "auto";
btn.title = String(AppState.ui.alertLastLine || "Engine error — review");
}
} catch (_e) {}
}
/* an alarm about the storage or a crash stays until it is solved: a new match or a new run does not take it away. The Clear button does, and a save that works again takes back its own. */
function ownAlarmText(t) { return /storage failure|storage blocked|local storage failed|crashed:|could not be saved|model safety stop|\[archive\]/i.test(String(t || "")); }
function ownAlarm() { return ownAlarmText(AppState.ui.alertOwnLine) || ownAlarmText(AppState.ui.alertLastLine); }
function storageAlarmSolved() { if (AppState.ui.alertNeedsReview && /storage failure|storage blocked|local storage failed|could not be saved/i.test(String(AppState.ui.alertOwnLine || AppState.ui.alertLastLine || ""))) acknowledgeGlobalEngineAlert(true); }
function acknowledgeGlobalEngineAlert(all) {
if (all !== true && AppState.ui.alertNeedsReview && ownAlarm()) return;
AppState.ui.alertNeedsReview = false;
AppState.ui.alertLastLine = "";
AppState.ui.alertOwnLine = "";
applyGlobalEngineAlertState();
}
function bbRdLimiter(max) {
let active = 0;
const queue = [];
const next = () => {
if (active >= max || !queue.length) return;
active++;
const {fn: fn, resolve: resolve, reject: reject} = queue.shift();
Promise.resolve().then(fn).then(resolve, reject).finally(() => {
active--;
next();
});
};
return fn => new Promise((resolve, reject) => {
queue.push({
fn: fn,
resolve: resolve,
reject: reject
});
next();
});
}
var BB_RD_FETCH_POOL = 8;
function raidLog(event, data) {
const payload = Object.assign({
event: event,
ts: Date.now()
}, data || {});
const level = /fatal|error|timeout|missing|failed/i.test(event) ? "ERROR" : /complete|verdict|passed/i.test(event) ? "VERDICT" : "INFO";
engineDebug(`Military Raid: ${event}`, payload);
if (typeof AFDB !== "undefined" && typeof AFDB.log === "function") {
AFDB.log(level, "RAID", event, payload);
}
return payload;
}
