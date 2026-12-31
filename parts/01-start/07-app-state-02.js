/* PART of index.html. */
},
set saveFailureCount(v) {
g_trackerSaveFailureCount = v;
},
get inputErrors() {
return g_fetchInputErrors;
},
set inputErrors(v) {
g_fetchInputErrors = v;
},
get auditIssues() {
return g_fetchAuditIssues;
},
set auditIssues(v) {
g_fetchAuditIssues = v;
}
},
context: {
get data() {
return g_massacreFetchContext;
},
set data(v) {
g_massacreFetchContext = v;
}
},
tracker: {
get state() {
return g_trackerState;
},
set state(v) {
g_trackerState = v;
},
get derived() {
/* Design: these numbers are worked out when a prediction or a page asks for them, not after every save. */
if (g_bbDerivedStale) {
g_bbDerivedStale = false;
rebuildTrackerDerivedState();
}
return g_trackerDerivedState;
},
set derived(v) {
g_trackerDerivedState = v;
}
}
};
function engineDebug(message, extra = null) {
try {
const _quietProbe = String(message || "") + " " + (extra && extra.request ? extra.request : "") + " " + (extra && extra.error ? extra.error : "") + " " + (extra && extra.url ? extra.url : "");
const _isRejection = String(message || "") === "UNHANDLED PROMISE REJECTION";
if (!_isRejection && typeof isIgnoredEngineWatchLine === "function" && isIgnoredEngineWatchLine(_quietProbe)) {
return;
}
const stamp = bbFmt12Time(new Date, true);
let detail = "";
if (extra !== null && extra !== undefined) {
if (typeof extra === "string") {
detail = extra;
} else if (typeof extra !== "object") {
detail = String(extra);
} else if (extra instanceof Error) {
detail = `${extra.message} | Stack: ${extra.stack}`;
} else {
const copy = Array.isArray(extra) ? [ ...extra ] : {
...extra
};
for (const k in copy) {
if (copy[k] instanceof Error) copy[k] = `${copy[k].message} | Stack: ${copy[k].stack}`;
}
try {
detail = JSON.stringify(copy);
} catch (err) {
detail = String(extra);
}
}
}
const line = detail ? `[${stamp}] ${message} | ${detail}` : `[${stamp}] ${message}`;
g_engineDebugLog.unshift(line);
if (g_engineDebugLog.length > ENGINE_DEBUG_LIMIT) g_engineDebugLog = g_engineDebugLog.slice(0, ENGINE_DEBUG_LIMIT);
try {
var _sevDbg = getDebugSeverity(line);
if ((_sevDbg === "error" || _sevDbg === "warn") && !_isRejection && typeof bbCaptureEngineErrorNote === "function") bbCaptureEngineErrorNote(_sevDbg === "error" ? "engine-error" : "engine-warn", String(line).slice(0, 300), "", false);
} catch (_sevDbgE) {}
if (_isRejection) {
if (!(extra && extra.expected === true)) triggerGlobalEngineAlert(line);
} else if (!isIgnoredEngineWatchLine(line)) {
const _probe = extra && typeof extra === "object" && !(extra instanceof Error) && !Array.isArray(extra) ? String(message || "") + (extra.error ? " error: " + String(extra.error) : "") : line;
if (getDebugSeverity(_probe) === "error") triggerGlobalEngineAlert(line);
}
renderEngineDebugPanel();
updateTrackerInsightsButton();
} catch (err) {
console.error("[BB Engine] engineDebug failed", err);
}
}
