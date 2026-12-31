/* PART of index.html. */
const integrityTag = document.getElementById(side === "A" ? "aIntegrityTag" : "bIntegrityTag");
if (integrityTag) {
integrityTag.style.display = "inline";
integrityTag.style.color = "#6b7280";
integrityTag.textContent = "· manual";
}
try {
if (typeof bbRefreshHomeVenueReadouts === "function") bbRefreshHomeVenueReadouts();
} catch (_eHvrMan) {}
invalidateFetchedAudit();
updateSectionLocks();
};
[ "input", "change", "paste" ].forEach(evt => el.addEventListener(evt, handleManualStatInput));
}
});
FIELD_GROUPS.markets.concat(last5SeriesFieldIds().filter(id => !bucketMap[id] && ![ "aFTH2H", "bFTH2H", "a1HH2H", "b1HH2H" ].includes(id))).forEach(id => {
const el = document.getElementById(id);
if (el) el.addEventListener("input", () => {
invalidateFetchedAudit();
updateSectionLocks();
});
});
setFetchInputErrors([]);
setFetchAuditIssues([]);
validateFetchSection();
window.addEventListener("error", event => {
if ((event?.message === "Script error." || event?.message === "Script error") && (!event?.lineno || event.lineno === 0)) {
return;
}
const detail = {
message: event?.message || "Unknown runtime error",
file: event?.filename || "inline",
line: event?.lineno || 0,
column: event?.colno || 0,
stack: event?.error?.stack || "No stack trace attached"
};
engineDebug("FATAL RUNTIME ERROR", detail);
});
if (!window.__BB_GLOBAL_REJECTION_LISTENER__) {
window.__BB_GLOBAL_REJECTION_LISTENER__ = function(event) {
const err = event && event.reason;
const detail = {
message: err && err.message ? err.message : String(err),
stack: err && err.stack ? err.stack : "No stack trace available",
expected: !!(err && err.bbExpectedNetwork === true)
};
if (typeof engineDebug === "function") engineDebug("UNHANDLED PROMISE REJECTION", detail);
};
window.addEventListener("unhandledrejection", window.__BB_GLOBAL_REJECTION_LISTENER__);
}
const inputsCopyBtn = document.getElementById("inputsCopyBtn");
if (inputsCopyBtn) {
inputsCopyBtn.addEventListener("click", () => {
const ids = [ "leagueSelect", "teamAName", "teamBName" ].concat([ ...document.querySelectorAll("input[id]") ].map(e => e.id).filter(id => /(Market|Scored|Allowed|H2H|Home|Away)$/.test(id) && /^(a|b|h|q|l|f|team)/.test(id)));
const out = {};
ids.forEach(id => {
const el = document.getElementById(id);
if (el && el.value && el.value.trim()) out[id] = el.value.trim();
});
try {
const picks = window.__lastRunFinalPicks || [];
if (picks.length) {
out.noPlayLog = picks.map(function(pk) {
return {
market: pk.marketKey || pk.name,
pick: pk.pick,
reason: pk.noPlayReason || pk.playReason || pk.whyPick || "" || null,
copyLog: pk.copyLog || null
};
});
}
} catch (_np) {}
const text = JSON.stringify(out, null, 2);
const setFb = ok => {
inputsCopyBtn.textContent = ok ? "✅" : "❌";
setTimeout(() => {
inputsCopyBtn.textContent = "🗒️";
}, 1800);
};
copyTextToClipboard(text, setFb);
});
}
});
