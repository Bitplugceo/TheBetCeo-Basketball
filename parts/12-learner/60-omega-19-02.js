/* PART of index.html. Inside installBBOmega, piece 19 of 19. */
const prevRender = window.renderConfigsPanel;
window.renderConfigsPanel = function() {
const panel = document.getElementById("trackerAnalyticsPanel");
try {
if (panel && panel.querySelector(".bbom-info-overlay.open")) return;
const detailsState = captureDetailsState(panel);
const pageY = window.scrollY || window.pageYOffset || 0;
const panelScrollTop = panel ? panel.scrollTop : 0;
if (typeof prevRender === "function") prevRender.apply(this, arguments);
if (!panel) return;
let dashboardHost = panel.querySelector("#bbomDashboardHost");
if (!dashboardHost) {
dashboardHost = document.createElement("div");
dashboardHost.id = "bbomDashboardHost";
panel.insertBefore(dashboardHost, panel.firstChild);
}
dashboardHost.innerHTML = render();
restoreDetailsState(panel, detailsState);
const legacyDetails = panel.querySelector("#bbLegacyLedgerDetails");
if (legacyDetails && legacyDetails.open && window.bbLegacyLedgerEnsureLoaded) window.bbLegacyLedgerEnsureLoaded(legacyDetails, false);
ensureLearnerInfoButtons(panel);
panel.scrollTop = panelScrollTop;
if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(() => {
try {
window.scrollTo(window.scrollX || 0, pageY);
} catch (_e) {}
});
} catch (e) {
noteError("OMEGA render: " + String(e && e.message || e), "omega");
}
};
const prevGate = typeof window.applyBBMarketGate === "function" ? window.applyBBMarketGate : null;
if (prevGate) window.applyBBMarketGate = function(picks, rawInputs, league, parsed) {
const r = prevGate.apply(this, arguments);
try {
const root = typeof AppState !== "undefined" ? AppState.context && AppState.context.data : null;
const meta = parsed && (parsed.fixtureMeta || parsed.matchMeta || parsed.eventMeta) || rawInputs && (rawInputs.fixtureMeta || rawInputs.matchMeta || rawInputs.eventMeta) || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null) || root || {};
postGate(picks, league, meta);
} catch (_e) {}
return r;
};
window.bbOmega = {
version: VERSION,
state: () => S,
run: runJob,
recoverHistory: recoverHistoricalLedger,
recoveryState: () => window.__bbOmegaHistoricalRecoveryState || null,
tick: tick,
render: render,
/* research only: a learned correction reaches live picks through the Evidence Engine alone */
calibrate: () => null,
calibrateResearch: calibrate,
refitCalibration: refitCalibration,
catchUpSettle: catchUpSettle,
storageGuard: storageGuard,
hardcodePack: hardcodePack,
learnerReport: bbLearnerChangeReport,
blendDelta: blendDelta,
corrScale: corrScale,
coreWeight: (kind, def) => def ,
coreWeightResearch: coreWeight,
onCapture: onCapture,
postGate: postGate,
memPredict: memPredict,
resolveTeam: resolveTeam,
labRows: labRows,
checkEra: checkEra,
showInfo: showInfo,
closeInfo: closeInfo,
rememberSection: (key, isOpen) => {
sectionOpen[String(key)] = !!isOpen;
},
copyText: async (btn, text) => {
const label = btn.dataset.label || (btn.dataset.label = btn.textContent);
try {
if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
else {
const ta = document.createElement("textarea");
ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select();
const ok = document.execCommand("copy"); ta.remove();
if (!ok) throw new Error("copy refused");
}
btn.textContent = "Copied";
} catch (_copy) { btn.textContent = "Copy failed"; }
setTimeout(() => { btn.textContent = label; }, 2000);
},
setLevel: n => {
var _frzG10 = window.BB_ENGINE_OVERHAUL_FREEZE;
var _frzLv = !((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})());
