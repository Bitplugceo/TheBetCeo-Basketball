/* PART of index.html. Inside installBBOmega, piece 19 of 19. */
var _next = clamp(Math.round(Number(n)) || 1, 1, 3);
if (_frzLv && _next !== S.level) {
if (_frzG10 && _frzG10.blocked) _frzG10.blocked("OMEGA", "setLevel " + S.level + " -> " + _next);
log("OVERHAUL FREEZE: autopilot level change to " + _next + " blocked; level remains " + S.level + ".");
refreshUi();
return S.level;
}
if (_next === S.level) return S.level;
S.level = _next;
log("Autopilot level set to " + S.level + ".");
saveNow();
refreshUi();
return S.level;
},
_internals: {
Walk: Walk,
evalTheta: evalTheta,
loadFacts: loadFacts,
fixtureUt: fixtureUt,
runLab: runLab,
runCoreLab: runCoreLab,
coreProj: coreProj,
extractSeries: extractSeries,
runNow: function() {
return runJob(true);
},
watchdog: watchdog,
playRows: playRows,
histEventRow: histEventRow,
histBatchKey: histBatchKey
}
};
(function boot() {
let tries = 0;
const iv = setInterval(() => {
tries++;
if (tries > 120 && tries % 20) return;
if (alReady()) {
clearInterval(iv);
{
Promise.resolve(window.bbDurable && window.bbDurable.ready ? window.bbDurable.ready() : true).catch(() => false).then(() => {
try {
FB = null;
loadFacts(true);
checkEra();
checkCfg();
} catch (_e) {}
const historyRecovery = recoverHistoricalLedger();
setTimeout(() => {
try {
tick();
} catch (_e) {}
}, 2e4);
historyRecovery.catch(e => ({ broken: String(e && e.message || e) })).then(recovery => {
try {
window.__bbOmegaHistoricalRecoveryState = recovery && recovery.broken ? { status: "ERROR", error: recovery.broken } : histRecoverySummary(recovery);
if (recovery && Number(recovery.pendingBeforeRun) > 0) {
FB = null;
loadFacts(true);
S.lab.lastSig = "";
}
refreshUi(true);
} catch (_e) {}
});
setInterval(tick, 6e4);
document.addEventListener("visibilitychange", () => {
if (!document.hidden) window.bbIdle(tick, 9e3);
});
});
}
}
}, 500);
})();
})();
