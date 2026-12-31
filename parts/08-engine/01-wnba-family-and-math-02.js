/* PART of index.html. */
var p = reg.update().then(function() {
var w = reg.waiting;
if (w) {
try {
w.postMessage({
type: "SKIP_WAITING"
});
} catch (_eW) {}
}
return true;
}).catch(function() {
return false;
});
return p;
} catch (_eU) {
return Promise.resolve(false);
}
};
window.__bbSwCheckUpdate();
document.addEventListener("visibilitychange", function() {
if (document.visibilityState === "visible") window.__bbSwCheckUpdate();
});
window.addEventListener("pageshow", function(e) {
if (e.persisted) window.__bbSwCheckUpdate();
});
if (reg.waiting) {
try {
reg.waiting.postMessage({
type: "SKIP_WAITING"
});
} catch (_e) {}
}
if (typeof engineDebug === "function") {
engineDebug("Service worker registered", {
scope: reg.scope
});
}
}).catch(function(err) {
if (typeof engineDebug === "function") {
engineDebug("Service worker registration failed (non-fatal)", {
error: err?.message || String(err)
});
}
});
});
}
