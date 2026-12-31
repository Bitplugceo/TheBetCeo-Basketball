/* PART of index.html. */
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
