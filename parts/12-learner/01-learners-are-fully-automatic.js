/* PART of index.html. */
(function() {
"use strict";
/* Design: Learners are fully automatic: each applies its own proven change without asking and writes it to the change
   log. */
var ENABLED = false;
var VERSION = "OF-1";
var initAt = new Date().toISOString();
var blockedLog = [];
function isActive() {
return ENABLED === true;
}
function blocked(system, action) {
try {
var entry = {
at: new Date().toISOString(),
system: String(system || "unknown"),
action: String(action || "unknown")
};
blockedLog.push(entry);
if (blockedLog.length > 200) blockedLog = blockedLog.slice(-200);
if (window.console && console.warn) console.warn("[OVERHAUL FREEZE] blocked " + entry.system + ": " + entry.action);
} catch (_e) {}
return true;
}
var gate = Object.freeze({
__brand: "OVERHAUL-FREEZE-GATE",
version: VERSION,
enabled: ENABLED,
initAt: initAt,
isActive: isActive,
blocked: blocked,
recentBlocked: function() {
return blockedLog.slice();
},
allowsMutation: allowsMutation
});
function allowsMutation() {
try {
if (installOk !== true) return false;
var d = Object.getOwnPropertyDescriptor(window, "BB_ENGINE_OVERHAUL_FREEZE");
if (!d || d.value !== gate || d.writable !== false || d.configurable !== false) return false;
if (window.BB_ENGINE_OVERHAUL_FREEZE !== gate) return false;
return isActive() === false;
} catch (_e) {
return false;
}
}
var installOk = false, installError = "";
try {
Object.defineProperty(window, "BB_ENGINE_OVERHAUL_FREEZE", {
value: gate,
writable: false,
configurable: false,
enumerable: true
});
var _d = Object.getOwnPropertyDescriptor(window, "BB_ENGINE_OVERHAUL_FREEZE");
if (_d && _d.value === gate && _d.writable === false && _d.configurable === false && window.BB_ENGINE_OVERHAUL_FREEZE === gate) installOk = true;
else installError = "freeze gate descriptor verification failed";
} catch (_e) {
installError = String(_e && _e.message || _e);
}
var helperOk = false;
if (installOk) {
try {
Object.defineProperty(window, "__bbOverhaulFreezeAllowsMutation", {
value: allowsMutation,
writable: false,
configurable: false,
enumerable: true
});
var _dh = Object.getOwnPropertyDescriptor(window, "__bbOverhaulFreezeAllowsMutation");
if (_dh && _dh.value === allowsMutation && _dh.writable === false && _dh.configurable === false) helperOk = true;
} catch (_eH) {}
if (!helperOk) {
installOk = false;
installError = "freeze helper publication failed";
}
}
if (!installOk) {
try {
if (window.console && console.error) console.error("[OVERHAUL FREEZE] gate installation failed: " + installError);
} catch (_e2) {}
try {
Object.defineProperty(window, "__BB_OVERHAUL_FREEZE_INSTALL_ERROR", {
value: String(installError),
writable: false,
configurable: false,
enumerable: true
});
} catch (_e3) {}
}
})();
