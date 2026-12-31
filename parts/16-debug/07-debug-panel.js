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
