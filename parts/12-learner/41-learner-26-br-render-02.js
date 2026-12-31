/* PART of index.html. Inside installBBAutonomousLearner, piece 26 of 26. */
function bbBrCapAudit() {
const live = g_bbAL.batches.filter(b => b && !b.source), day = Date.now() - 864e5;
const mk = live.reduce((a, b) => a + (b.markets || []).length, 0), np = live.reduce((a, b) => a + (b.markets || []).filter(m => m.decision === "NO PLAY").length, 0);
return {
runs: live.length,
events: new Set(live.map(b => b.eventKey)).size,
markets: mk,
noPlay: np,
last24: live.filter(b => b.capturedAtMs >= day).length,
parlay: live.filter(b => b.origin === "auto_parlay").length,
preKick: live.filter(b => b.eventIdVerified && b.eventDateMs && b.capturedAtMs < b.eventDateMs).length,
last: live.reduce((m, b) => Math.max(m, b.capturedAtMs || 0), 0),
legacy: g_bbAL.batches.length - live.length
};
}
window.bbBrain = {
run: bbBrRun,
state: bbBr,
render: bbBrRender,
repair: bbBrRepairLegacyActuals
};
window.__bbLegacyLedgerRenderCache = window.__bbLegacyLedgerRenderCache || {
html: null,
revision: -1,
promise: null
};
window.bbLegacyLedgerEnsureLoaded = function(details, force) {
const d = details || document.getElementById("bbLegacyLedgerDetails");
const currentHost = () => document.getElementById("bbLegacyLedgerContent");
let host = currentHost();
if (!host) return Promise.resolve(false);
if (!force && (!d || d.open !== true)) return Promise.resolve(false);
const cache = window.__bbLegacyLedgerRenderCache;
const revision = Number(window.__bbLegacyLedgerRevision) || 0;
const attach = () => {
const liveHost = currentHost();
if (!liveHost || !liveHost.isConnected) return false;
const nowRevision = Number(window.__bbLegacyLedgerRevision) || 0;
if (cache.html == null || cache.revision !== nowRevision) {
cache.html = bbRenderLearnerPage();
cache.revision = nowRevision;
}
liveHost.innerHTML = cache.html;
liveHost.dataset.loaded = "1";
liveHost.dataset.loading = "0";
liveHost.removeAttribute("aria-busy");
return true;
};
if (host.dataset.loaded === "1" && cache.revision === revision) return Promise.resolve(true);
if (cache.promise) return cache.promise.then(() => attach()).catch(() => false);
host.dataset.loading = "1";
host.setAttribute("aria-busy", "true");
cache.promise = Promise.resolve(window.__bbALBridge && window.__bbALBridge.init ? window.__bbALBridge.init() : null).then(() => new Promise(resolve => {
const defer = typeof requestAnimationFrame === "function" ? requestAnimationFrame : fn => setTimeout(fn, 0);
defer(() => {
try {
resolve(attach());
} catch (e) {
const liveHost = currentHost();
if (liveHost) {
liveHost.textContent = "Legacy ledger failed to render: " + String(e && e.message || e);
liveHost.dataset.loading = "0";
liveHost.removeAttribute("aria-busy");
}
resolve(false);
}
});
})).finally(() => {
cache.promise = null;
});
return cache.promise;
};
window.renderConfigsPanel = function() {
const panel = document.getElementById("trackerAnalyticsPanel");
if (!panel) return;
try {
if (typeof syncTrackerModalView === "function") syncTrackerModalView();
} catch (_e) {}
try {
panel.classList.remove("tracker-hidden");
} catch (_e) {}
if (panel.style) panel.style.display = "block";
panel.innerHTML = bbBrRender() + '<details id="bbLegacyLedgerDetails" style="margin-top:12px;border:1px solid #2e4a7a;background:#0f172a" ontoggle="if(this.open&&window.bbLegacyLedgerEnsureLoaded)window.bbLegacyLedgerEnsureLoaded(this,false)"><summary style="color:#7dd3fc;padding:12px 10px;min-height:46px;display:flex;align-items:center;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-tap-highlight-color:transparent">Full learning ledger (results and history)</summary><div id="bbLegacyLedgerContent" style="padding:8px 0">Open to load the full legacy ledger.</div></details>';
};
