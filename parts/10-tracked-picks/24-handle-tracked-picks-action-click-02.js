/* PART of index.html. */
function handleTrackedPicksActionClick(event) {
const target = event?.target;
if (!target) return;
const deleteBtn = target.closest?.(".tracker-delete-pick-btn");
if (deleteBtn) {
event.preventDefault();
event.stopPropagation();
if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
const encoded = deleteBtn.getAttribute("data-sig") || "";
let sig = "";
try {
sig = encoded ? bbSigDecode(encoded) : "";
} catch (decodeErr) {
sig = encoded;
}
if (sig) {
deleteTrackedPickBySignature(sig).catch(err => {
console.error("[BB Engine] delete click failed", err);
});
}
return;
}
const dispToggle = target.closest?.(".tracker-disp-toggle");
if (dispToggle) {
const pid = dispToggle.dataset.pid || "";
const encodedSettleSig = dispToggle.getAttribute("data-settle-sig") || "";
let settleSig = "";
try {
settleSig = encodedSettleSig ? bbSigDecode(encodedSettleSig) : "";
} catch (_decodeOpenSig) {
settleSig = encodedSettleSig;
}
if (pid) {
window.__bbTrackerOpenSettle = window.__bbTrackerOpenSettle || {};
if (encodedSettleSig) window.__bbTrackerOpenSettle[encodedSettleSig] = true;
dispToggle.style.display = "none";
const actEl = document.getElementById("act-" + pid);
if (actEl) actEl.style.display = "flex";
}
return;
}
const customBtn = target.closest?.(".tracker-custom-settle-btn");
if (customBtn) {
const encoded = customBtn.getAttribute("data-sig") || "";
const sig = encoded ? bbSigDecode(encoded) : "";
if (sig) settleTrackedPickManualFull(sig);
return;
}
const settledEdit = target.closest?.(".tracker-settled-edit-btn");
if (settledEdit) {
const encoded = settledEdit.getAttribute("data-sig") || "";
const sig = encoded ? bbSigDecode(encoded) : "";
if (sig) settleTrackedPickManualFull(sig);
return;
}
const btn = target.closest?.(".tracker-settle-btn");
if (!btn) return;
const resultStatus = String(btn.getAttribute("data-manual-settle") || "").toLowerCase();
const encodedSig = String(btn.getAttribute("data-sig") || "");
const signature = encodedSig ? bbSigDecode(encodedSig) : "";
if (!signature || ![ "win", "loss", "push" ].includes(resultStatus)) return;
btn.disabled = true;
const settle = async () => {
g_manualSettleInFlight = true;
try {
const ok = await settleTrackedPick(signature, resultStatus);
if (!ok) {
trackerDebug("manual settle did not apply", {
signature: signature,
result: resultStatus
});
}
} finally {
g_manualSettleInFlight = false;
}
};
settle().catch(err => {
console.error("[BB Engine] manual settle failed", err);
trackerDebug("manual settle failed", {
error: String(err?.message || err),
result: resultStatus
});
}).finally(() => {
btn.disabled = false;
});
}
