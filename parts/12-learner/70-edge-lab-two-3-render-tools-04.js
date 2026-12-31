/* PART of index.html. Inside bbEdgeLab2Module, piece 3 of 4. */
function init() {
wrap("pushTrackerStateToServer", function(r, e) {
if (e) {
sync.lastErr = String(e.message || e).slice(0, 100);
} else if (r && r.ok === false) {
sync.lastErr = "push rejected";
} else {
sync.lastPush = Date.now();
}
});
wrap("hydrateTrackedPicks", function(r, e) {
if (e) sync.lastErr = String(e.message || e).slice(0, 100); else if (typeof g_bbHydrateMiss !== "undefined" && g_bbHydrateMiss) sync.lastErr = "the server did not answer"; else {
sync.lastPull = Date.now();
sync.lastErr = "";
}
});
setTimeout(function() {
try {
refreshScopes();
} catch (e) {}
}, 15e3);
setInterval(function() {
if (!document.hidden && (!window.bbBgOk || window.bbBgOk())) {
try {
EL.scopes(false);
} catch (e) {}
}
}, 3e5);
setInterval(function() {
settledWatch();
}, 3e4);
setTimeout(settledWatch, 5e3);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
