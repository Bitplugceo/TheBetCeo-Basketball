/* PART of index.html. Inside bbEdgeLabModule, piece 5 of 5. */
window.bbEdgeLab = {
open: open,
close: close,
refresh: render,
pauseFor: pauseFor,
scopes: scopes,
captureNow: captureClosing,
config: CFG,
releaseEpoch: releaseEpoch,
releaseScope: releaseScope,
registerTab: registerTab,
setAsyncRefresher: function(fn) {
asyncRefresher = fn;
},
scopeSig: scopeSig,
setScopeCache: function(map, sig) {
scopeCache = {
sig: sig || scopeSig(),
at: Date.now(),
map: map
};
},
helpers: {
num: num,
lc: lc,
esc: esc,
pct: pct,
fx: fx,
sgn: sgn,
cls: cls,
table: table,
label: label,
tally: tally,
ledgerRows: ledgerRows,
alState: alState,
calibration: calibration,
clvData: clvData,
clvField: CLV_FIELD,
clvSwap: CLV_SWAP,
pickSide: pickSide,
sideDir: sideDir,
parseLines: parseLines,
loadEvent: loadEvent,
wilson: wilson,
groupBy: groupBy
},
_pure: {
ledgerRows: ledgerRows,
tally: tally,
wilson: wilson,
replayScope: replayScope,
computeScopes: computeScopes,
calibration: calibration,
triggerCheck: triggerCheck,
recoverCheck: recoverCheck,
pct: pct,
label: label,
winReset: winReset,
winPush: winPush,
triggerFromState: triggerFromState,
CFG: CFG,
DAY: DAY
}
};
window.bbApplyAutoPauseGate = applyGate;
if (typeof document !== "undefined") {
var wire = function() {
setTimeout(function() {
try {
if (typeof window.bbIdle === "function") window.bbIdle(function() {
scopes(false);
}, 0);
} catch (e) {}
}, 2e4);
var closing = function() {
if (!window.bbBgOk || window.bbBgOk()) captureClosing();
};
setTimeout(closing, 3e4);
setInterval(closing, 9e4);
document.addEventListener("visibilitychange", function() {
if (!document.hidden) setTimeout(closing, 12e3);
});
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire); else wire();
}
})();
