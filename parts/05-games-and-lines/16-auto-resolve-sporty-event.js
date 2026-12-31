/* PART of index.html. */
function bbVisibleWipe(keepTeams) {
const root = document.querySelector(".wrapper") || document;
root.querySelectorAll("input, textarea").forEach(i => {
if (keepTeams && (i.id === "teamAName" || i.id === "teamBName")) return;
if (i.type === "checkbox" || i.type === "radio") i.checked = false; else i.value = "";
i.style.borderColor = "";
});
document.querySelectorAll(".autofill-indicator").forEach(t => {
t.style.display = "none";
});
[ "syndicateDashboard" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.remove();
});
try {
setStatusText("", "");
} catch (_e) {}
try {
setFetchAuditIssues([]);
} catch (_e) {}
try {
resetResultsTable();
} catch (_e) {}
const t = document.getElementById("results");
if (t) t.style.display = "none";
try {
if (typeof applyLast5SeriesAlert === "function") applyLast5SeriesAlert();
} catch (_e) {}
try {
if (typeof renderHeaderErrorState === "function") renderHeaderErrorState();
} catch (_e) {}
[ "leagueSection", "marketSection", "teamASection", "teamBSection", "h2hSection" ].forEach(id => {
try {
closeSection(id);
} catch (_e) {}
});
try {
openSection("espnSection");
} catch (_e) {}
}
/* LOCKED INPUT bbAfterBlank: owner order, do not change. */
function bbAfterBlank(fn, still) {
const gen = window.__bbMatchGen || 0;
const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : cb => setTimeout(cb, 16);
window.__bbBlankPending = gen;
raf(() => raf(() => setTimeout(() => {
/* Design: the games of a league are loaded as long as that league is chosen, also when the page was wiped once more in between. */
if (still ? !still() : (window.__bbMatchGen || 0) !== gen) return;
window.__bbBlankPending = null;
try {
fn();
} catch (e) {
try {
logDebug("after-blank loader failed", e);
} catch (_e) {}
}
}, 0)));
}
/* END LOCKED INPUT */
const BB_AUTO_LINES_TIMEOUT_MS = 12000;
let bbAutoSnapText = "";
function bbAutoLinesStatus(msg, kind) {
try {
/* Design: the age of saved lines stays on the screen when a second read of the same game follows. */
const snap = /^(?:Bangbet|SportyBet|Superbet) lines \([^)]*\)/.exec(msg || "");
if (snap) bbAutoSnapText = snap[0];
else if (msg && msg.indexOf("No line offered") !== 0) bbAutoSnapText = "";
else if (bbAutoSnapText) msg = msg ? bbAutoSnapText + " · " + msg : bbAutoSnapText;
window.__bbLineReason = kind === "warn" || /^No line offered/.test(msg || "") ? String(msg || "") : "";
const vis = document.getElementById("marketAutoStatus");
if (vis) {
vis.textContent = msg || "";
vis.style.color = kind === "warn" ? "#8a5a00" : kind === "ok" ? "#2f8f4a" : "";
vis.style.display = msg ? "block" : "none";
}
} catch (_e) {}
}
const BB_STATS_WARM_TTL_MS = 10 * 60 * 1e3;
