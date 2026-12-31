/* PART of index.html. */
let secondError = null;
window.__bbFreshHistoryRetry = true;
try {
result = await originalFetchCore.apply(this, args);
} catch (e) {
secondError = e;
} finally {
window.__bbFreshHistoryRetry = false;
}
if ((window.__bbMatchGen || 0) !== gen) return result;
report = inspectInputs();
if (report.issues.length || secondError) {
if (secondError) report.issues.unshift("Retry fetch error: " + String(secondError.message || secondError));
surfaceIncompleteWarning(report, true);
window.__bbLastInputIntegrity = {
ok: false,
retried: true,
report: report
};
} else if (report.missing && report.missing.length) {
window.__bbLastInputIntegrity = {
ok: true,
retried: true,
report: report
};
surfaceMissingNotice(report, true);
} else {
window.__bbLastInputIntegrity = {
ok: true,
retried: true,
report: report
};
if (typeof setStatusHTML === "function") setStatusHTML('<div style="font-weight:800;color:#2e7d32">✅ All required regulation-only input series verified: 10 valid games per required field. One retry was needed.</div>', "ok");
}
return result;
} finally {
setTimeout(function() { if (typeof unlockFetchBtn === "function") unlockFetchBtn(); else if (button) button.disabled = false; }, 2e3);
}
};
wrappedFetchCore.__bbOriginal = originalFetchCore; window.fetchESPN_CORE = wrappedFetchCore;
try {
fetchESPN_CORE = wrappedFetchCore;
} catch (_globalBindError) {}
}
})();
