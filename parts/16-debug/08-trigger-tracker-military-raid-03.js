/* PART of index.html. */
function updateTrackerInsightsButton() {
const copyBtn = document.getElementById("trackerCopyDataBtn");
const configBtn = document.getElementById("trackerConfigBtn");
const militaryBtn = document.getElementById("trackerMilitaryRaidBtn");
const titleEl = document.getElementById("trackerHeadTitle");
if (titleEl) {
if (isTrackerPicksView()) titleEl.textContent = "Tracked Picks"; else if (isTrackerDebugView()) titleEl.textContent = "System Logs"; else if (isTrackerReportView()) titleEl.textContent = "Engine Report"; else if (isTrackerConfigsView()) titleEl.textContent = "Self-Learning Engine"; else if (isTrackerHealthView()) titleEl.textContent = "Engine Health";
}
if (militaryBtn) {
militaryBtn.style.display = isTrackerConfigsView() || isTrackerHealthView() ? "none" : "";
}
if (isTrackerHealthView() && typeof updateEnginePerformanceScore === "function") {
updateEnginePerformanceScore();
}
if (copyBtn) {
copyBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none";
copyBtn.textContent = "📋";
copyBtn.title = isTrackerReportView() ? "Copy tracker report" : "Copy entire Learning page, including collapsed sections";
copyBtn.onclick = null;
}
if (configBtn) {
configBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none";
}
}
function copyTextToClipboard(text, done) {
const payload = String(text == null ? "" : text);
const finish = function(ok) {
try {
if (typeof done === "function") done(!!ok);
} catch (_eDone) {}
};
const legacyCopy = function() {
try {
const ta = document.createElement("textarea");
ta.value = payload;
ta.setAttribute("readonly", "");
ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
document.body.appendChild(ta);
try { ta.focus(); ta.select(); try { ta.setSelectionRange(0, payload.length); } catch (_eSel) {} return !!document.execCommand("copy"); } finally { ta.remove(); }
} catch (_eLegacy) {
return false;
}
};
try {
if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
navigator.clipboard.writeText(payload).then(function() {
finish(true);
}, function() {
finish(legacyCopy());
});
return;
}
} catch (_eClip) {}
finish(legacyCopy());
}
function _flashTrackerCopyBtn(ok) {
const btn = document.getElementById("trackerCopyDataBtn");
if (!btn) return;
btn.textContent = ok ? "✅" : "❌";
setTimeout(function() {
btn.textContent = "📋";
}, 1500);
}
function _trackerPanelCopyText(fallbackTitle) {
const panel = document.getElementById("trackerAnalyticsPanel");
const titleEl = document.getElementById("trackerHeadTitle");
const body = panel ? String(panel.innerText || panel.textContent || "").trim() : "";
if (!body) return "";
const title = (titleEl && titleEl.textContent ? titleEl.textContent.trim() : "") || fallbackTitle;
const head = title + " - " + bbFmt12DateTime(new Date);
return head + "\n" + "=".repeat(Math.min(head.length, 48)) + "\n" + body;
}
