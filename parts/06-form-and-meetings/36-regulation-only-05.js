/* PART of index.html. */
const isQuarter = l => /\bQ[1-4]\b|quarter/i.test(l), typed = labels.filter(l => !isQuarter(l));
if (typed.length) msg += ". " + typed.length + " required series need manual entry: " + typed.join(", ") + ".";
if (labels.some(isQuarter)) msg += " Quarter scores are missing, so the quarter markets stay off for this game; typing them in does not help.";
if (venueLabels.length) msg += " Venue series incomplete (auto-filled from the provider pool, read-only): " + venueLabels.join(", ") + ".";
if (typeof setStatusHTML === "function") setStatusHTML('<div style="font-weight:700;color:#b54708">' + safeText(msg) + "</div>", ""); else if (typeof setStatusText === "function") setStatusText(msg, "");
} catch (_warnMissing) {}
}
if (typeof bbQxSetDirect === "function") {
window.bbQxSetDirect = function(side, teamId, stats) {
const pack = st => st && Array.isArray(st.qScored) && Array.isArray(st.qAllowed) && (st.qGames > 0 || st.qHistoryAuthoritative === true) ? {
sc: st.qScored,
al: st.qAllowed,
n: Number(st.qGames) || 0,
ft: Number(st.ftGames) || 0,
authoritative: st.qHistoryAuthoritative === true,
failures: Number(st.qSummaryErrors) || 0
} : null;
const overall = pack(stats);
window.__bbQxDirect = window.__bbQxDirect || {
A: null,
B: null
};
window.__bbQxDirect[side] = overall ? {
id: String(teamId || ""),
overall: overall
} : null;
};
try {
bbQxSetDirect = window.bbQxSetDirect;
} catch (_e) {}
}
if (typeof window.fetchESPN_CORE === "function" && !window.__BB_FETCH_RETRY_WRAPPER_V1__) {
window.__BB_FETCH_RETRY_WRAPPER_V1__ = true;
const originalFetchCore = window.fetchESPN_CORE;
const wrappedFetchCore = async function() {
const args = arguments;
const gen = window.__bbMatchGen || 0;
let result, firstError = null;
try {
result = await originalFetchCore.apply(this, args);
} catch (e) {
firstError = e;
}
if ((window.__bbMatchGen || 0) !== gen) return result;
let report = inspectInputs();
if (!report.issues.length && !firstError) {
window.__bbLastInputIntegrity = {
ok: report.ok,
retried: false,
report: report
};
if (report.missing && report.missing.length) surfaceMissingNotice(report, false);
return result;
}
if (window.__abortSignal && window.__abortSignal.aborted) {
if (firstError) throw firstError;
return result;
}
const button = $("fetchBtn");
if (button) button.disabled = true;
if (typeof setStatusHTML === "function") setStatusHTML('<span class="spinner"></span>Incomplete or inconsistent inputs — performing one clean retry…', "loading");
try {
clearHistoryBeforeRetry();
