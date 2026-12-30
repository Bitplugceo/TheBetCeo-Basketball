/* PART of index.html. Inside installBBOmega, piece 19 of 19. */
let uiT = 0;
function refreshUi(throttle) {
try {
if (document.querySelector(".bbom-info-overlay.open")) return;
if (document.hidden) return;
if (throttle && nowMs() - uiT < (S.job && S.job.running || settleBusy ? 8e3 : 700)) return;
uiT = nowMs();
if (document.querySelector(".bbom") && typeof window.renderConfigsPanel === "function") window.renderConfigsPanel();
} catch (_e) {}
}
function captureDetailsState(panel) {
const state = Object.create(null), counts = Object.create(null);
if (!panel) return state;
Array.from(panel.querySelectorAll("details")).forEach((el, index) => {
let key;
if (el.id) key = "id:" + el.id; else if (el.dataset && el.dataset.section) key = "section:" + el.dataset.section; else {
const summary = el.querySelector("summary");
const label = String(summary ? summary.textContent : "details").replace(/\s+/g, " ").trim();
counts[label] = (counts[label] || 0) + 1;
key = "summary:" + label + "#" + counts[label];
}
state[key] = !!el.open;
});
return state;
}
function restoreDetailsState(panel, state) {
if (!panel || !state) return;
const counts = Object.create(null);
Array.from(panel.querySelectorAll("details")).forEach(el => {
let key;
if (el.id) key = "id:" + el.id; else if (el.dataset && el.dataset.section) key = "section:" + el.dataset.section; else {
const summary = el.querySelector("summary");
const label = String(summary ? summary.textContent : "details").replace(/\s+/g, " ").trim();
counts[label] = (counts[label] || 0) + 1;
key = "summary:" + label + "#" + counts[label];
}
if (Object.prototype.hasOwnProperty.call(state, key)) el.open = state[key];
});
}
function ensureLearnerInfoButtons(panel) {
if (!panel) return;
const selector = ".bbal-card,.bbal-stat,.bbal-hero,.bbal-notice,.bbbr .hero,.bbbr .k,.bbbr .sec";
Array.from(panel.querySelectorAll(selector)).forEach(card => {
if (card.querySelector(":scope > .bbom-info-auto") || card.querySelector(":scope > .bbom-info-btn") || card.querySelector(":scope > summary > .bbom-info-auto")) return;
const heading = card.querySelector(".bbal-card-title,.bbal-stat .label,.bbal-overline,.bbbr .sec > h3,.bbbr .hero h2,.bbbr .k span:first-child,h2,h3,strong,b") || card.querySelector(".bbal-stat .sub,.bbal-card-sub,.bbal-intro,.muted");
let label = String(heading ? heading.textContent : "Section information").replace(/\s+/g, " ").trim();
if (!label) label = "Section information";
label = label.slice(0, 110);
const keyBase = "learner_info_" + label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 64);
const descNode = card.querySelector(".bbal-card-sub,.bbal-stat .sub,.bbal-intro,.bbal-note,.bbbr .muted,p") || (card.classList.contains("bbal-notice") ? card : null);
const desc = String(descNode ? descNode.textContent : "").replace(/\s+/g, " ").trim().slice(0, 650);
const key = (keyBase || "learner_info_section") + "_" + (Array.from(label + "|" + desc).reduce((h, c) => (h * 31 + c.codePointAt(0)) | 0, 0) >>> 0).toString(36);
INFO[key] = {
title: label + " — information",
body: "<p>" + esc(desc || "This panel presents learner or backtester information for “" + label + "”.") + "</p><p>Use the displayed counts, validation state and evidence together. These diagnostics are descriptive; they do not guarantee future prediction outcomes. Opening this help does not change engine settings or stored results.</p>"
};
const button = document.createElement("button");
button.type = "button";
button.className = "bbom-info-auto";
button.textContent = "ℹ️";
button.setAttribute("aria-label", "Information about " + label);
button.setAttribute("title", "Information about " + label);
button.addEventListener("click", function(event) {
event.preventDefault();
event.stopPropagation();
showInfo(key);
});
const directSummary = card.matches("details") ? card.querySelector(":scope > summary") : null;
if (directSummary) {
directSummary.appendChild(button);
} else {
card.insertBefore(button, card.firstChild);
}
});
}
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
