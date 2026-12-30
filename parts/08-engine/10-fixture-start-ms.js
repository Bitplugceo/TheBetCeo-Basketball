/* PART of index.html. */
(function() {
if (typeof window === "undefined") return;
try {
[ "BB_NET_FAILS_V1", "BB_NET_FAILS_V2", "BB_ERR_NOTES_V1", "BB_ERR_NOTES_V2", "BB_CROSSCHECK_V1", "BB_HIST_LEDGER_V1", "BB_GOD_AUTONOMY_STATE_V1", "BB_LOCKED_CONFIG_V1", "BB_LEARNED_CONSTANTS", "BB_VERIFIED_TUNINGS", "BB_VERIFIED_TUNINGS_FT", "BB_VERIFIED_TUNINGS_H1", "BB_PROMOTION_HISTORY", "BB_TUNER_LOG", "BB_TUNER_ROLLBACKS", "BB_TUNER_PROPOSAL_META_V2", "BB_CONFIG_EVALUATION_STATE_V2", "BB_TUNER_LAST_APPLIED_V2", "BB_CALIBRATION_METRICS_BY_LEAGUE", "BB_INVARIANT_FAILURES", "BB_SIGNAL_MODEL_LEARNED" ].concat(Object.keys(localStorage).filter(k => /^BB_(VERIFIED_CONFIG|OOS_CUTOFF)_/.test(k))).forEach(k => localStorage.removeItem(k));
} catch (_oldE) {}
})();
(function() {
if (typeof console === "undefined" || !console.error) return;
try {
if (typeof window !== "undefined" && window.__bbConsoleHooked) return;
if (typeof window !== "undefined") window.__bbConsoleHooked = true;
} catch (_chE) {
return;
}
var _origErr = console.error.bind(console);
var _inHook = false;
console.error = function() {
var _args = arguments;
try {
if (!_inHook) {
_inHook = true;
var _msg = "";
try {
_msg = Array.prototype.map.call(_args, function(a) {
if (a == null) return "";
if (typeof a === "string") return a;
if (a && a.message) return String(a.message);
try {
return JSON.stringify(a);
} catch (_je) {
return String(a);
}
}).join(" ");
} catch (_me) {}
if (_msg && !/ResizeObserver/i.test(_msg) && typeof bbCaptureEngineErrorNote === "function") bbCaptureEngineErrorNote("console", String(_msg).slice(0, 300), "", false);
}
} catch (_ce) {}
_inHook = false;
return _origErr.apply(null, _args);
};
})();
(function() {
if (typeof document === "undefined") return;
function relabel() {
var a = String((document.getElementById("teamAName") || {}).value || "").trim() || "Team A", b = String((document.getElementById("teamBName") || {}).value || "").trim() || "Team B";
[ [ "aFTH2H", a, "home" ], [ "bFTH2H", b, "away" ], [ "a1HH2H", a, "home" ], [ "b1HH2H", b, "away" ] ].forEach(function(x) {
var el = document.getElementById(x[0]);
if (el) {
el.placeholder = x[1] + " (" + x[2] + ") points in H2H, newest first";
el.setAttribute("aria-label", el.placeholder);
}
});
}
document.addEventListener("input", function(e) {
if (e && e.target && (e.target.id === "teamAName" || e.target.id === "teamBName")) relabel();
});
document.addEventListener("DOMContentLoaded", function() {
relabel();
});
document.addEventListener("focusin", relabel);
window.bbRelabelH2H = relabel;
})();
function bbCurLeague() {
return String((document.getElementById("leagueSelect") || {}).value || "");
}
function bbFixtureStartMs() {
try {
var sel = document.getElementById("fixtureSelect"), opt = sel && sel.options[sel.selectedIndex];
var ed = opt && opt.dataset && opt.dataset.eventDate;
if (!ed) {
var fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
ed = fm && (fm.eventDate || fm.startTimestamp);
}
if (!ed) return 0;
var ms = typeof ed === "number" ? ed < 1e12 ? ed * 1e3 : ed : Date.parse(ed);
return Number.isFinite(ms) ? ms : 0;
} catch (_e) {
return 0;
}
}
