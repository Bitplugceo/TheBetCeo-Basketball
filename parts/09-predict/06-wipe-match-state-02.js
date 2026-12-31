/* PART of index.html. */
const _bm = document.getElementById("marketAutoStatus");
if (_bm) {
_bm.textContent = "";
_bm.style.color = "";
}
try {
const _snap = /league/.test(String(reason || "")) ? window.__bbLabelInit : window.__bbLabelLeague || window.__bbLabelInit;
bbLabelRestore(_snap);
} catch (_e) {}
try {
if (window.bbLeaguePicker && typeof window.bbLeaguePicker.refresh === "function") window.bbLeaguePicker.refresh();
} catch (_e) {}
try {
if (typeof AppState !== "undefined" && AppState.ui && !ownAlarm()) AppState.ui.alertNeedsReview = false;
if (typeof renderHeaderErrorState === "function") renderHeaderErrorState();
} catch (_e) {}
try {
engineDebug("match state wiped", {
reason: reason || "",
gen: window.__bbMatchGen
});
} catch (_e) {}
return window.__bbMatchGen;
}
