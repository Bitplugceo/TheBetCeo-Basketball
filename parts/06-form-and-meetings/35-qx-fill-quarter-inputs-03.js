/* PART of index.html. */
function bbQxFillQuarterInputs() {
try {
const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data;
/* the boxes were filled from the saved statistics: only a late run of the game before can ask here */
if (window.bbFastRepredict && window.bbFastRepredict.holds && window.bbFastRepredict.holds(root)) return true;
const league = root && (root.league || root.leagueKey) || document.getElementById("leagueSelect")?.value || "";
const periods = getLeagueRegulationPeriods(league);
[ "A", "B" ].forEach(side => {
const prefix = side.toLowerCase(), rows = root?.[side]?.overall?.overallGameRows5 || [];
for (let q = 1; q <= 4; q++) {
const own = periods === 4 ? rows.map(r => r["q" + q]) : [];
const allowed = periods === 4 ? rows.map(r => r["oppQ" + q]) : [];
const valid = arr => arr.length > 0 && arr.length <= 10 && arr.every(v => Number.isSafeInteger(v) && v >= 0);
const a = document.getElementById(prefix + "Q" + q + "Scored"), b = document.getElementById(prefix + "Q" + q + "Allowed");
if (a) a.value = valid(own) ? own.join(",") : "";
if (b) b.value = valid(allowed) ? allowed.join(",") : "";
}
if (window.__bbQxManual) window.__bbQxManual[side] = false;
});
try {
if (typeof bbPrefillSecondHalfInputs === "function") bbPrefillSecondHalfInputs(league, root);
} catch (_e) {}
return true;
} catch (e) {
try {
if (typeof logDebug === "function") logDebug("bbQxFillQuarterInputs canonical-ledger failure", e);
} catch (_l) {}
return false;
}
}
(function bindQxInputs() {
if (window.__bbQxInputsBound) return;
window.__bbQxInputsBound = true;
BB_QX_INPUT_TEAMS.forEach(function(p) {
var side = p.toUpperCase();
var overallIds = [];
for (var q = 1; q <= 4; q++) {
overallIds.push(p + "Q" + q + "Scored");
overallIds.push(p + "Q" + q + "Allowed");
}
overallIds.forEach(function(id) {
var el = document.getElementById(id);
if (!el) return;
[ "input", "change", "paste" ].forEach(function(evt) {
el.addEventListener(evt, function() {
window.__bbQxManual[side] = true;
});
});
});
});
})();
